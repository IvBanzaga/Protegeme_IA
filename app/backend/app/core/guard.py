"""Middleware ASGI de protección temprana para el backend de ProtegeMe AI.

Atiende, antes de llegar al endpoint de análisis:
1. Canonicalización de alias de las rutas de análisis conocidas con una o más
   barras finales, incluidas sus formas codificadas (H-11/R-33): se resuelve
   antes del limitador para que una petición lógica no consuma dos cupos de
   frecuencia ni provoque un 429 tras una redirección 307. No se normaliza
   ninguna otra variante de ruta.
2. Límite de tamaño declarado (``Content-Length``) sin leer el cuerpo (H-04/O-11).
3. Interruptor de servicio (H-02): con SERVICE_ENABLED=false responde 503
   estático y no invoca el proveedor.
4. Límite de frecuencia por cliente (H-01): responde 429 estático y no invoca
   el proveedor.
5. Cupo de concurrencia para la subida de imagen antes de leer el cuerpo y de
   que FastAPI/Starlette parsee el multipart (H-10/R-27/R-34): si no hay cupo
   responde 503 estático sin parsear el formulario; el cupo es independiente
   del de los análisis JSON, se mantiene durante la petición y se libera
   siempre en ``finally``.
6. Lectura acotada del cuerpo (``Content-Length`` ausente/incorrecto o
   ``chunked``): al superar el límite responde 413 estático sin entregar la
   petición al endpoint (H-04/H-09).

Los controles 3 y 4 se evalúan antes de consumir el cuerpo para no gastar
memoria/ancho de banda en peticiones que serán rechazadas. El literal de la
subida de imagen se aplica a ``/api/analyze/image`` y a su alias con barra
final una vez canonicalizado (O-11).

Los mensajes son estáticos, en español y no revelan configuración ni secretos.
"""

from __future__ import annotations

import json
from collections.abc import Awaitable, Callable
from typing import Any

from app.core import config
from app.core.config import Settings
from app.core.protection import (
    IMAGE_GATE_HELD_STATE_KEY,
    MESSAGE_CONCURRENCY_LIMIT,
    get_image_concurrency_gate,
    get_rate_limiter,
    resolve_client_ip,
)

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
_ANALYZE_ENDPOINT_PATHS = frozenset(
    {
        "/api/analyze/message",
        "/api/analyze/email",
        "/api/analyze/url",
        "/api/analyze/image",
    }
)
# H-11/R-33: solo el alias exacto de una ruta registrada seguido de una o más
# barras finales se resuelve a su ruta canónica (incluye el caso que Starlette
# redirigiría con 307 y las variantes codificadas que ASGI entrega ya
# decodificadas). El resto de variantes (barras internas dobles, segmentos
# adicionales, rutas ajenas) sigue el enrutado normal.
def _canonical_analyze_path(path: str) -> str | None:
    if not path.endswith("/"):
        return None
    candidate = path.rstrip("/")
    if candidate in _ANALYZE_ENDPOINT_PATHS:
        return candidate
    return None


_IMAGE_ENDPOINT_PATH = "/api/analyze/image"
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

        # H-11/R-33: resuelve los alias con barras finales (repetidas o
        # codificadas) de las rutas de análisis antes de cualquier control.
        # Así la petición lógica se atiende directamente (sin 307 que vuelva a
        # atravesar el middleware y consuma otro cupo), manteniendo los mismos
        # controles, método, query, cuerpo y endpoint que la ruta canónica.
        canonical_path = _canonical_analyze_path(path)
        if canonical_path is not None:
            scope = dict(scope)
            scope["path"] = canonical_path
            path = canonical_path

        # H-04/O-11: rechazo temprano por tamaño declarado sin consumir cuerpo.
        # La subida de imagen tiene su propio límite (archivo + sobrecarga
        # multipart) en la ruta canónica; el resto de rutas mantiene el límite
        # general.
        if method == "POST" and path == _IMAGE_ENDPOINT_PATH:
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

        # H-10/R-34: el cupo de concurrencia de la imagen (independiente del de
        # análisis JSON) se adquiere antes de leer el cuerpo y de que
        # FastAPI/Starlette parsee el multipart. Se libera siempre al terminar
        # la petición, también ante errores de lectura, parseo, validación,
        # OCR, proveedor, cancelación o desconexión.
        image_gate = None
        if method == "POST" and path == _IMAGE_ENDPOINT_PATH:
            gate = get_image_concurrency_gate(settings.max_concurrent_analyses)
            if not gate.acquire(blocking=False):
                await _send_json(send, 503, MESSAGE_CONCURRENCY_LIMIT)
                return
            image_gate = gate
            scope = dict(scope)
            state = scope.get("state")
            state = dict(state) if isinstance(state, dict) else {}
            state[IMAGE_GATE_HELD_STATE_KEY] = True
            scope["state"] = state

        try:
            # H-04/H-09: lectura acotada para cuerpos sin Content-Length fiable
            # o enviados en chunked. Si la suma supera el límite se responde
            # 413 y no se llama al endpoint.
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
        finally:
            if image_gate is not None:
                image_gate.release()
