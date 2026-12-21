"""Modelos Pydantic del contrato de análisis de ProtegeMe AI.

Se usan para validar la respuesta estructurada del modelo antes de que
cualquier dato llegue al cliente. Los valores enumerados están restringidos a
las opciones aprobadas en el preanálisis (Etapa 0) y se rechazan campos
adicionales.

Los textos se normalizan para eliminar artefactos de formato (Markdown, listas
o numeraciones sueltas) que el modelo pudiera incluir dentro de los campos.
"""

from __future__ import annotations

import re
from enum import StrEnum
from typing import Annotated

from pydantic import BaseModel, BeforeValidator, ConfigDict, Field

_MARKDOWN_FENCE_PREFIX = "```"
_HEADING_PREFIX = re.compile(r"^#{1,6}\s+")
_LIST_PREFIX = re.compile(r"^(?:[-*•·–—]+|\d{1,2}[.)])\s+")
_MARKER_ONLY = re.compile(r"^(?:[-*•·–—]+|\d{1,2}[.)])$")
_TRAILING_NUMBERING = re.compile(r"\s+\d{1,2}[.)]\s*$")
_BOLD_PATTERN = re.compile(r"\*\*([^*]+)\*\*")
_INLINE_CODE_PATTERN = re.compile(r"`([^`\n]+)`")
_SPACES_PATTERN = re.compile(r"\s+")


def _clean_model_text(value: object) -> object:
    """Limpia artefactos de formato sin alterar el contenido del mensaje.

    - Convierte saltos de línea y espacios no separables en espacios simples.
    - Elimina prefijos de lista/encabezado y numeraciones sueltas.
    - Descarta líneas compuestas solo por marcadores ("-", "1.").
    - Retira marcas de negrita y de código inline.
    - Rechaza el campo si no queda contenido utilizable.

    No interpreta HTML ni Markdown: solo normaliza el texto que se mostrará
    como texto plano en el frontend.
    """
    if not isinstance(value, str):
        return value

    normalized = value.replace("\r\n", "\n").replace("\r", "\n").replace("\u00a0", " ")
    lines: list[str] = []

    for raw_line in normalized.split("\n"):
        line = raw_line.strip()
        if not line or line.startswith(_MARKDOWN_FENCE_PREFIX):
            continue

        line = _HEADING_PREFIX.sub("", line)

        previous = None
        while previous != line:
            previous = line
            line = _LIST_PREFIX.sub("", line, count=1).strip()

        line = _TRAILING_NUMBERING.sub("", line).strip()
        if not line or _MARKER_ONLY.match(line):
            continue

        line = _BOLD_PATTERN.sub(r"\1", line)
        line = _INLINE_CODE_PATTERN.sub(r"\1", line)
        line = _SPACES_PATTERN.sub(" ", line).strip()
        if line and not _MARKER_ONLY.match(line):
            lines.append(line)

    cleaned = " ".join(lines).strip()
    if not cleaned:
        raise ValueError("El campo de texto no contiene contenido utilizable.")
    return cleaned


class ContentType(StrEnum):
    """Tipo de contenido analizado."""

    MESSAGE = "message"
    EMAIL = "email"
    URL = "url"
    IMAGE = "image"


class RiskLevel(StrEnum):
    """Nivel de riesgo orientativo del contrato del dossier."""

    LOW = "low"
    CAUTION = "caution"
    HIGH = "high"
    CRITICAL = "critical"


class Confidence(StrEnum):
    """Confianza declarada por el modelo."""

    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"


ShortText = Annotated[
    str,
    BeforeValidator(_clean_model_text),
    Field(min_length=1, max_length=300),
]
NameText = Annotated[
    str,
    BeforeValidator(_clean_model_text),
    Field(min_length=1, max_length=80),
]
EvidenceText = Annotated[
    str,
    BeforeValidator(_clean_model_text),
    Field(min_length=1, max_length=400),
]
ExplanationText = Annotated[
    str,
    BeforeValidator(_clean_model_text),
    Field(min_length=1, max_length=600),
]
SummaryText = Annotated[
    str,
    BeforeValidator(_clean_model_text),
    Field(min_length=1, max_length=500),
]


class Signal(BaseModel):
    """Señal observada en el contenido analizado."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    name: NameText
    evidence: EvidenceText
    explanation: ExplanationText


class AnalysisResult(BaseModel):
    """Respuesta estructurada y validada de un análisis.

    No se aceptan claves adicionales ni valores fuera de las enumeraciones.
    """

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    content_type: ContentType
    summary: SummaryText
    risk_level: RiskLevel
    confidence: Confidence
    signals: list[Signal] = Field(default_factory=list, max_length=10)
    preventive_actions: list[ShortText] = Field(min_length=1, max_length=10)
    if_already_interacted: list[ShortText] = Field(default_factory=list, max_length=10)
    limitations: list[ShortText] = Field(default_factory=list, max_length=10)
