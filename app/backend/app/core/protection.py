"""Controles de protección en memoria para el backend de ProtegeMe AI.

Incluye:
- Limitación de frecuencia por cliente (ventana deslizante) para H-01.
- Cotas de concurrencia separadas para el análisis JSON/proveedor y para la
  subida/OCR de imagen (R-34), de modo que una subida lenta no bloquee los
  análisis JSON.
- Resolución de la IP del cliente sin confiar por defecto en cabeceras de proxy.

Los almacenes son en memoria y por proceso. No guardan el texto analizado ni
ningún dato personal salvo la clave de cliente (IP) y marcas temporales
monótonas necesarias para contar peticiones. Su alcance ante múltiples
procesos o instancias se documenta en el informe de remediación.

Cada ámbito de concurrencia (análisis JSON y subida/OCR de imagen) tiene su
propia cota igual a ``max_concurrent_analyses``. La concurrencia agregada
queda acotada a 2 × ese valor (no crece sin límite) y una subida lenta de
imagen no agota el cupo de los análisis JSON (R-34).
"""

from __future__ import annotations

import ipaddress
import math
import threading
import time
from collections import OrderedDict, deque
from collections.abc import Mapping
from dataclasses import dataclass
from typing import Any

from app.core.config import Settings

# Mensaje estático común para el límite de concurrencia (H-05/H-10).
MESSAGE_CONCURRENCY_LIMIT = (
    "El servicio está recibiendo demasiadas solicitudes simultáneas. "
    "Inténtalo de nuevo en unos minutos."
)

# Clave de estado por petición con la que el middleware indica al endpoint de
# imagen que ya mantiene adquirido el cupo de concurrencia (H-10).
IMAGE_GATE_HELD_STATE_KEY = "protegeme_image_gate_held"


@dataclass(frozen=True, slots=True)
class RateLimitDecision:
    """Resultado de comprobar el límite de frecuencia."""

    allowed: bool
    retry_after: int = 0


class SlidingWindowRateLimiter:
    """Limitador de ventana deslizante por cliente, seguro entre hilos."""

    def __init__(self, max_requests: int, window_seconds: int, max_clients: int):
        self._max_requests = max_requests
        self._window_seconds = float(window_seconds)
        self._max_clients = max_clients
        self._lock = threading.Lock()
        self._buckets: OrderedDict[str, deque[float]] = OrderedDict()

    def check(self, key: str) -> RateLimitDecision:
        """Registra una petición si hay cupo y devuelve la decisión."""
        now = time.monotonic()
        cutoff = now - self._window_seconds
        with self._lock:
            bucket = self._buckets.get(key)
            if bucket is None:
                bucket = deque()
                self._buckets[key] = bucket
                while len(self._buckets) > self._max_clients:
                    self._buckets.popitem(last=False)
            else:
                self._buckets.move_to_end(key)

            while bucket and bucket[0] <= cutoff:
                bucket.popleft()

            if len(bucket) >= self._max_requests:
                oldest = bucket[0]
                retry_after = max(1, int(math.ceil(oldest + self._window_seconds - now)))
                return RateLimitDecision(allowed=False, retry_after=retry_after)

            bucket.append(now)
            return RateLimitDecision(allowed=True)


_limiters_lock = threading.Lock()
_limiters: dict[tuple[int, int, int], SlidingWindowRateLimiter] = {}

_gates_lock = threading.Lock()
_gates: dict[tuple[str, int], threading.BoundedSemaphore] = {}


def get_rate_limiter(settings: Settings) -> SlidingWindowRateLimiter:
    """Devuelve el limitador correspondiente a la configuración vigente."""
    key = (
        settings.rate_limit_requests,
        settings.rate_limit_window_seconds,
        settings.rate_limit_max_clients,
    )
    with _limiters_lock:
        limiter = _limiters.get(key)
        if limiter is None:
            limiter = SlidingWindowRateLimiter(*key)
            _limiters[key] = limiter
        return limiter


def _get_concurrency_gate(
    limit: int,
    scope: str,
) -> threading.BoundedSemaphore:
    """Devuelve el semáforo de un ámbito y límite concretos."""
    key = (scope, limit)
    with _gates_lock:
        gate = _gates.get(key)
        if gate is None:
            gate = threading.BoundedSemaphore(limit)
            _gates[key] = gate
        return gate


def get_concurrency_gate(
    limit: int,
    scope: str = "analysis",
) -> threading.BoundedSemaphore:
    """Devuelve un semáforo por ámbito; el ámbito por defecto es análisis JSON.

    Se conserva como punto de acceso genérico; el middleware y los endpoints
    usan los ayudantes explícitos para no compartir cupo entre imagen y JSON.
    """
    return _get_concurrency_gate(limit, scope)


def get_analysis_concurrency_gate(limit: int) -> threading.BoundedSemaphore:
    """Cupo de análisis JSON y llamadas al proveedor desde esos análisis."""
    return _get_concurrency_gate(limit, "analysis")


def get_image_concurrency_gate(limit: int) -> threading.BoundedSemaphore:
    """Cupo de subida, parseo, validación y OCR de imágenes (R-34)."""
    return _get_concurrency_gate(limit, "image")


def reset_protection_state() -> None:
    """Vacía los contadores y semáforos en memoria (uso en pruebas)."""
    with _limiters_lock:
        _limiters.clear()
    with _gates_lock:
        _gates.clear()


def _header_values(scope: Mapping[str, Any], header_name: str) -> list[str]:
    target = header_name.lower().encode("latin-1")
    values: list[str] = []
    for name, value in scope.get("headers", []):
        if name.lower() == target:
            try:
                values.append(value.decode("latin-1"))
            except (UnicodeDecodeError, AttributeError):
                continue
    return values


def resolve_client_ip(scope: Mapping[str, Any], header_name: str | None) -> str:
    """Obtiene la IP del cliente para limitar peticiones.

    Por defecto usa la IP de la conexión (`scope["client"]`). Solo si se ha
    configurado expresamente una cabecera de proxy se consulta esa cabecera,
    tomando la última entrada válida (el salto más cercano al proxy de
    confianza) y validándola como IP. Si falta o no es válida, se usa la IP de
    la conexión, de modo que una cabecera manipulada no permite eludir el
    límite cuando no hay proxy configurado.
    """
    client = scope.get("client")
    fallback = "unknown"
    if client and isinstance(client, (list, tuple)) and client[0]:
        fallback = str(client[0])

    if not header_name:
        return fallback

    values = _header_values(scope, header_name)
    if not values:
        return fallback

    raw_value = values[-1]
    for part in reversed(raw_value.split(",")):
        candidate = part.strip()
        if not candidate:
            continue
        try:
            return str(ipaddress.ip_address(candidate))
        except ValueError:
            continue
    return fallback
