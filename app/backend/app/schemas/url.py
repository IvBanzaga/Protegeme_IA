"""Esquema de entrada para la comprobación textual de enlaces."""

from __future__ import annotations

import ipaddress
import unicodedata
from urllib.parse import urlsplit

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_URL_LENGTH = 2_048


class UrlAnalysisRequest(BaseModel):
    """URL pegada por el usuario. Se analiza como texto, nunca se visita."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)

    url: str = Field(
        min_length=1,
        max_length=MAX_URL_LENGTH,
        description="Dirección web que se desea comprobar.",
    )

    @field_validator("url", mode="before")
    @classmethod
    def validate_url(cls, value: object) -> str:
        if not isinstance(value, str):
            raise ValueError("La URL debe ser texto.")
        # Se recorta solo espacio exterior; el interior y los controles se
        # rechazan en lugar de eliminarse para no alterar la dirección.
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("La URL no puede estar vacía.")
        if len(cleaned) > MAX_URL_LENGTH:
            raise ValueError(
                f"La URL no puede superar los {MAX_URL_LENGTH} caracteres."
            )
        if any(char.isspace() for char in cleaned):
            raise ValueError("La URL no puede contener espacios.")
        if "\\" in cleaned:
            raise ValueError("La URL contiene una barra invertida no permitida.")
        if any(unicodedata.category(char) in {"Cc", "Cf"} for char in cleaned):
            raise ValueError("La URL contiene caracteres de control no permitidos.")

        parts = urlsplit(cleaned)
        scheme = parts.scheme.lower()
        if scheme not in {"http", "https"}:
            raise ValueError("La URL debe empezar por http:// o https://.")
        if not parts.netloc or not parts.hostname:
            raise ValueError("La URL no contiene un dominio válido.")
        try:
            port = parts.port
        except ValueError as exc:
            raise ValueError("La URL contiene un puerto no válido.") from exc
        if port is not None and not 1 <= port <= 65_535:
            raise ValueError("La URL contiene un puerto no válido.")

        hostname = parts.hostname
        if len(hostname) > 253:
            raise ValueError("El dominio de la URL es demasiado largo.")

        is_ip = False
        try:
            ipaddress.ip_address(hostname)
            is_ip = True
        except ValueError:
            is_ip = False

        if not is_ip:
            labels = hostname.split(".")
            if any(not label or len(label) > 63 for label in labels):
                raise ValueError("El dominio de la URL no es válido.")
            try:
                ascii_host = hostname.encode("idna").decode("ascii")
            except UnicodeError as exc:
                raise ValueError("El dominio de la URL no es válido.") from exc
            if len(ascii_host) > 253:
                raise ValueError("El dominio de la URL es demasiado largo.")

        return cleaned
