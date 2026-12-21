"""Esquema de entrada para el análisis de mensajes."""

from __future__ import annotations

import unicodedata

from pydantic import BaseModel, ConfigDict, Field, field_validator

MAX_MESSAGE_LENGTH = 5000


class MessageAnalysisRequest(BaseModel):
    """Mensaje de texto enviado por el usuario para su análisis."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=False)

    text: str = Field(
        min_length=1,
        max_length=MAX_MESSAGE_LENGTH,
        description="Mensaje sospechoso que se desea analizar.",
    )

    @field_validator("text", mode="before")
    @classmethod
    def normalize_text(cls, value: object) -> str:
        """Normaliza controles, conserva saltos/tabulaciones y valida el límite."""
        if not isinstance(value, str):
            raise ValueError("El mensaje debe ser texto.")

        normalized = value.replace("\r\n", "\n").replace("\r", "\n")
        cleaned = "".join(
            char
            for char in normalized
            if char in "\n\t"
            or unicodedata.category(char) not in {"Cc", "Cf"}
        ).strip()

        if not cleaned:
            raise ValueError("El mensaje no puede estar vacío.")
        if len(cleaned) > MAX_MESSAGE_LENGTH:
            raise ValueError(
                f"El mensaje no puede superar los {MAX_MESSAGE_LENGTH} caracteres."
            )
        return cleaned
