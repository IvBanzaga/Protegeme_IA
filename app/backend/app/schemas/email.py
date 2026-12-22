"""Esquema de entrada para el análisis de correos electrónicos."""

from __future__ import annotations

import re

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.schemas.validation import normalize_user_text

MAX_BODY_LENGTH = 8_000
MAX_SUBJECT_LENGTH = 500
MAX_SENDER_NAME_LENGTH = 200
MAX_SENDER_ADDRESS_LENGTH = 254
MAX_LINKS_LENGTH = 2_000

# Validación sintáctica estricta de una dirección de correo electrónico ASCII.
_EMAIL_PATTERN = re.compile(
    r"^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@"
    r"[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?"
    r"(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$"
)


class EmailAnalysisRequest(BaseModel):
    """Correo pegado manualmente por el usuario para su análisis."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)

    sender_name: str | None = Field(
        default=None,
        max_length=MAX_SENDER_NAME_LENGTH,
        description="Nombre visible del remitente.",
    )
    sender_address: str | None = Field(
        default=None,
        max_length=MAX_SENDER_ADDRESS_LENGTH,
        description="Dirección de correo indicada por el usuario.",
    )
    subject: str | None = Field(
        default=None,
        max_length=MAX_SUBJECT_LENGTH,
        description="Asunto del correo.",
    )
    body: str = Field(
        min_length=1,
        max_length=MAX_BODY_LENGTH,
        description="Cuerpo del correo.",
    )
    links: str | None = Field(
        default=None,
        max_length=MAX_LINKS_LENGTH,
        description="Enlaces incluidos en el correo, si se indican aparte.",
    )

    @field_validator("sender_name", mode="before")
    @classmethod
    def normalize_sender_name(cls, value: object) -> str | None:
        return normalize_user_text(
            value,
            field_label="El nombre del remitente",
            max_length=MAX_SENDER_NAME_LENGTH,
            required=False,
        )

    @field_validator("sender_address", mode="before")
    @classmethod
    def normalize_sender_address(cls, value: object) -> str | None:
        cleaned = normalize_user_text(
            value,
            field_label="La dirección del remitente",
            max_length=MAX_SENDER_ADDRESS_LENGTH,
            required=False,
        )
        if cleaned is None:
            return None
        local_part = cleaned.split("@", 1)[0]
        if (
            not _EMAIL_PATTERN.fullmatch(cleaned)
            or len(local_part) > 64
            or local_part.startswith(".")
            or local_part.endswith(".")
            or ".." in local_part
        ):
            raise ValueError(
                "La dirección del remitente no tiene un formato válido."
            )
        return cleaned

    @field_validator("subject", mode="before")
    @classmethod
    def normalize_subject(cls, value: object) -> str | None:
        return normalize_user_text(
            value,
            field_label="El asunto",
            max_length=MAX_SUBJECT_LENGTH,
            required=False,
        )

    @field_validator("body", mode="before")
    @classmethod
    def normalize_body(cls, value: object) -> str:
        cleaned = normalize_user_text(
            value,
            field_label="El cuerpo del correo",
            max_length=MAX_BODY_LENGTH,
            required=True,
        )
        # ``required=True`` garantiza que no sea None.
        assert cleaned is not None
        return cleaned

    @field_validator("links", mode="before")
    @classmethod
    def normalize_links(cls, value: object) -> str | None:
        return normalize_user_text(
            value,
            field_label="Los enlaces indicados",
            max_length=MAX_LINKS_LENGTH,
            required=False,
        )
