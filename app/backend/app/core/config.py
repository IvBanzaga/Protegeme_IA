"""Configuración del backend de ProtegeMe AI.

Lee la configuración desde variables de entorno y, en desarrollo, desde un
archivo .env local situado en la raíz de la aplicación (`app/.env`).

Los valores sensibles nunca se registran ni se exponen: el resto del código
consulta únicamente lo que necesita y los errores no incluyen secretos.
"""

from __future__ import annotations

import os
import re
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path
from urllib.parse import urlsplit, urlunsplit

# Raíz de la aplicación: app/backend/app/core/config.py -> app/
ENV_FILE_PATH = Path(__file__).resolve().parents[3] / ".env"

_TRUE_VALUES = {"1", "true", "yes", "on", "si", "sí"}
_FALSE_VALUES = {"0", "false", "no", "off"}
_HEADER_NAME_PATTERN = re.compile(r"^[A-Za-z0-9-]+$")

DEFAULT_MAX_IMAGE_UPLOAD_BYTES = 2_000_000
MAX_IMAGE_UPLOAD_BYTES_LIMIT = 4_000_000


class ConfigurationError(RuntimeError):
    """Falta un valor obligatorio o su formato no es válido."""


def _load_env_file(path: Path) -> None:
    """Carga pares KEY=VALUE de un .env sin sobrescribir el entorno.

    Loader mínimo, sin dependencias externas: ignora comentarios y líneas
    vacías, admite comillas simples o dobles alrededor del valor y no
    interpreta expansiones. Nunca registra los valores leídos.
    """
    try:
        raw_text = path.read_text(encoding="utf-8")
    except FileNotFoundError:
        return
    except OSError as exc:
        raise ConfigurationError(
            "No se ha podido leer el archivo de entorno local."
        ) from exc

    for raw_line in raw_text.splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, _, value = line.partition("=")
        key = key.strip()
        if not key or key in os.environ:
            continue
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in {'"', "'"}:
            value = value[1:-1]
        os.environ[key] = value


def _read_str(name: str, default: str | None = None) -> str | None:
    value = os.environ.get(name)
    if value is None:
        return default
    value = value.strip()
    return value or default


def _read_bool(name: str, default: bool) -> bool:
    value = os.environ.get(name)
    if value is None or not value.strip():
        return default
    normalized = value.strip().lower()
    if normalized in _TRUE_VALUES:
        return True
    if normalized in _FALSE_VALUES:
        return False
    raise ConfigurationError(f"El valor de {name} no es un booleano válido.")


def _read_base_url(name: str) -> str | None:
    value = _read_str(name)
    if value is None:
        return None
    parts = urlsplit(value)
    try:
        _ = parts.port
    except ValueError as exc:
        raise ConfigurationError(f"{name} no es una URL válida.") from exc
    if (
        parts.scheme != "https"
        or not parts.hostname
        or parts.username is not None
        or parts.password is not None
        or parts.query
        or parts.fragment
    ):
        raise ConfigurationError(
            f"{name} debe ser una URL HTTPS válida, sin credenciales, "
            "consulta ni fragmento."
        )
    return urlunsplit(
        (parts.scheme, parts.netloc, parts.path.rstrip("/"), "", "")
    )


def _read_header_name(name: str) -> str | None:
    """Lee un nombre de cabecera HTTP opcional y lo normaliza a minúsculas."""
    value = _read_str(name)
    if value is None:
        return None
    if not _HEADER_NAME_PATTERN.fullmatch(value):
        raise ConfigurationError(
            f"{name} debe ser un nombre de cabecera HTTP válido."
        )
    return value.lower()


def _read_number(
    name: str,
    default: float,
    minimum: float,
    maximum: float,
    *,
    as_int: bool = False,
) -> float | int:
    value = os.environ.get(name)
    if value is None or not value.strip():
        return default
    try:
        parsed = float(value)
    except ValueError as exc:
        raise ConfigurationError(f"El valor de {name} debe ser numérico.") from exc
    if not minimum <= parsed <= maximum:
        raise ConfigurationError(
            f"{name} debe estar entre {minimum} y {maximum}."
        )
    return int(parsed) if as_int else parsed


@dataclass(frozen=True, slots=True)
class Settings:
    """Configuración validada del backend, sin exponer secretos."""

    app_env: str
    service_enabled: bool
    litellm_base_url: str | None
    litellm_api_key: str | None = field(repr=False)
    cohere_model: str | None
    cohere_timeout_seconds: float
    cohere_max_tokens: int
    cohere_temperature: float
    rate_limit_requests: int = 10
    rate_limit_window_seconds: int = 60
    rate_limit_max_clients: int = 10_000
    rate_limit_client_ip_header: str | None = None
    max_concurrent_analyses: int = 4
    max_request_body_bytes: int = 65_536
    max_image_upload_bytes: int = DEFAULT_MAX_IMAGE_UPLOAD_BYTES

    @property
    def has_litellm_credentials(self) -> bool:
        return bool(self.litellm_base_url and self.litellm_api_key)

    @property
    def has_cohere_model(self) -> bool:
        return bool(self.cohere_model)

    @property
    def is_production(self) -> bool:
        return self.app_env.strip().lower() == "production"


def load_settings(env_file: Path = ENV_FILE_PATH) -> Settings:
    """Carga y valida la configuración desde el entorno y el .env local."""
    _load_env_file(env_file)
    return Settings(
        app_env=_read_str("APP_ENV", "development") or "development",
        service_enabled=_read_bool("SERVICE_ENABLED", True),
        litellm_base_url=_read_base_url("LITELLM_BASE_URL"),
        litellm_api_key=_read_str("LITELLM_API_KEY"),
        cohere_model=_read_str("COHERE_MODEL"),
        cohere_timeout_seconds=float(
            _read_number("COHERE_TIMEOUT_SECONDS", 30.0, 1.0, 120.0)
        ),
        cohere_max_tokens=int(_read_number("COHERE_MAX_TOKENS", 700, 64, 2048, as_int=True)),
        cohere_temperature=float(_read_number("COHERE_TEMPERATURE", 0.2, 0.0, 1.0)),
        rate_limit_requests=int(
            _read_number("RATE_LIMIT_REQUESTS", 10, 1, 1000, as_int=True)
        ),
        rate_limit_window_seconds=int(
            _read_number("RATE_LIMIT_WINDOW_SECONDS", 60, 1, 86_400, as_int=True)
        ),
        rate_limit_max_clients=int(
            _read_number("RATE_LIMIT_MAX_CLIENTS", 10_000, 100, 1_000_000, as_int=True)
        ),
        rate_limit_client_ip_header=_read_header_name(
            "RATE_LIMIT_CLIENT_IP_HEADER"
        ),
        max_concurrent_analyses=int(
            _read_number("MAX_CONCURRENT_ANALYSES", 4, 1, 100, as_int=True)
        ),
        max_request_body_bytes=int(
            _read_number(
                "MAX_REQUEST_BODY_BYTES", 65_536, 1024, 10_485_760, as_int=True
            )
        ),
        max_image_upload_bytes=int(
            _read_number(
                "MAX_IMAGE_UPLOAD_BYTES",
                DEFAULT_MAX_IMAGE_UPLOAD_BYTES,
                1024,
                MAX_IMAGE_UPLOAD_BYTES_LIMIT,
                as_int=True,
            )
        ),
    )


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Devuelve la configuración cargada una sola vez por proceso."""
    return load_settings()
