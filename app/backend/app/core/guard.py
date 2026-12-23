"""Middleware ASGI de protección temprana para el backend de ProtegeMe AI.

Aplica, en este orden, antes de llegar al endpoint de análisis:
1. Límite de tamaño declarado (``Content-Length``) sin leer el cuerpo (H-04).
2. Interruptor de servicio (H-02): con SERVICE_ENABLED=false responde 503
   estático y no invoca el proveedor.
3. Límite de frecuencia por cliente (H-01): responde 429 estático y no invoca
   el proveedor.
4. Lectura acotada del cuerpo (``Content-Length`` ausente/incorrecto o
   ``chunked``): al superar el límite responde 413 estático sin entregar la
   petición al endpoint (H-04/H-09).

Los controles 2 y 3 se evalúan antes de consumir el cuerpo para no gastar
memoria/ancho de banda en peticiones que serán rechazadas. El literal de la
subida de imagen se aplica tanto a ``/api/analyze/image`` como a su variante
con barra final (O-11).

Los mensajes son estáticos, en español y no revelan configuración ni secretos.
"""

from __future__ import annotations

import json
from collections.abc import Awaitable, Callable
from typing import Any

from app.core import config
from app.core.config import Settings
from app.core.protection import get_rate_limiter, resolve_client_ip

MESSAGE_PAYLOAD_TOO_LARGE = (
    "La petición supera el tamaño máximo permitido. "
    "Reduce el tamaño del mensaje e inténtalo de nuevo."
)
MESSAGE_SERVICE_DISABLED = (
    "El servicio de análisis está temporalmente desactivado. "
    "Inténtalo de nuevo más tarde."
)
MESSAGE_RATE_LIMITED = (
    "Se han realizado demasiadas solicitudes en poco tiempo. "
    "Espera un momento e inténtalo de nuevo."
)

_BODY_METHODS = {"POST", "PUT", "PATCH"}
_ANALYZE_PATH_PREFIX = "/api/analyze/"
_IMAGE_ENDPOINT_PATHS = frozenset({"/api/analyze/image", "/api/analyze/image/"})
_IMAGE_MULTIPART_OVERHEAD_BYTES = 65_536


async def _send_json(
    send: Callable[[dict[str, Any]], Awaitable[None]],
    status_code: int,
    detail: str,
    extra_headers: dict[str, str] | None = None,
) -> None:
    body = json.dumps({"detail": detail}, ensure_ascii=False).encode("utf-8")
    headers: list[tuple[bytes, bytes]] = [
        (b"content-type", b"application/json; charset=utf-8"),
        (b"content-length", str(len(body)).encode("ascii")),
    ]
    if extra_headers:
        for name, value in extra_headers.items():
            headers.append(
                (name.lower().encode("ascii"), value.encode("latin-1"))
            )
    await send(
        {
            "type": "http.response.start",
            "status": status_code,
            "headers": headers,
        }
    )
    await send({"type": "http.response.body", "body": body, "more_body": False})


class RequestGuardMiddleware:
    """Middleware ASGI puro con límites tempranos y sin almacenar contenido."""

    def __init__(
        self,
        app: Callable[..., Awaitable[None]],
        settings_getter: Callable[[], Settings] | None = None,
    ) -> None:
        self.app = app
        self._settings_getter = settings_getter or (lambda: config.get_settings())

    def _settings(self) -> Settings:
        return self._settings_getter()

    @staticmethod
    def _declared_length(scope: dict[str, Any]) -> int | None:
        lengths = [
            value
            for name, value in scope.get("headers", [])
            if name.lower() == b"content-length"
        ]
        if not lengths:
            return None
        try:
            return int(lengths[-1].decode("ascii").strip())
        except (UnicodeDecodeError, ValueError):
            return None

    async def _read_bounded_body(
        self,
        receive: Callable[[], Awaitable[dict[str, Any]]],
        limit: int,
    ) -> tuple[bytes | None, bool]:
        """Lee el cuerpo hasta el límite.

        Devuelve (cuerpo, excede_limite). Si excede, el cuerpo es None.
        """
        chunks: list[bytes] = []
        total = 0
        while True:
            message = await receive()
            if message.get("type") == "http.disconnect":
                return None, False
            if message.get("type") != "http.request":
                continue
            chunk = message.get("body", b"") or b""
            total += len(chunk)
            if total > limit:
                return None, True
            chunks.append(chunk)
            if not message.get("more_body", False):
                return b"".join(chunks), False

    async def __call__(
        self,
        scope: dict[str, Any],
        receive: Callable[[], Awaitable[dict[str, Any]]],
        send: Callable[[dict[str, Any]], Awaitable[None]],
    ) -> None:
        if scope.get("type") != "http":
            await self.app(scope, receive, send)
            return

        settings = self._settings()
        method = str(scope.get("method", "")).upper()
        path = str(scope.get("path", ""))

        # H-04/O-11: rechazo temprano por tamaño declarado sin consumir cuerpo.
        # La subida de imagen tiene su propio límite (archivo + sobrecarga
        # multipart) tanto con barra final como sin ella; el resto de rutas
        # mantiene el límite general.
        if method == "POST" and path in _IMAGE_ENDPOINT_PATHS:
            limit = (
                settings.max_image_upload_bytes
                + _IMAGE_MULTIPART_OVERHEAD_BYTES
            )
        else:
            limit = settings.max_request_body_bytes
        declared = self._declared_length(scope)
        if declared is not None and declared > limit:
            await _send_json(send, 413, MESSAGE_PAYLOAD_TOO_LARGE)
            return

        # H-02, H-01 y H-09: SERVICE_ENABLED y límite de frecuencia se
        # comprueban antes de leer el cuerpo. Así una petición rechazada no
        # consume el cuerpo completo (chunked o no) ni memoria asociada.
        if path.startswith(_ANALYZE_PATH_PREFIX):
            if not settings.service_enabled:
                await _send_json(send, 503, MESSAGE_SERVICE_DISABLED)
                return

            client_key = resolve_client_ip(
                scope, settings.rate_limit_client_ip_header
            )
            decision = get_rate_limiter(settings).check(client_key)
            if not decision.allowed:
                await _send_json(
                    send,
                    429,
                    MESSAGE_RATE_LIMITED,
                    {"Retry-After": str(decision.retry_after)},
                )
                return

        # H-04/H-09: lectura acotada para cuerpos sin Content-Length fiable o
        # enviados en chunked. Si la suma supera el límite se responde 413 y no
        # se llama al endpoint.
        if method in _BODY_METHODS:
            body, too_large = await self._read_bounded_body(receive, limit)
            if too_large:
                await _send_json(send, 413, MESSAGE_PAYLOAD_TOO_LARGE)
                return
            if body is None:
                return
            delivered = False

            async def replay_receive() -> dict[str, Any]:
                nonlocal delivered
                if not delivered:
                    delivered = True
                    return {
                        "type": "http.request",
                        "body": body,
                        "more_body": False,
                    }
                return await receive()

            receive = replay_receive

        await self.app(scope, receive, send)
