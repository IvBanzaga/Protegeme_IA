"""Utilidades de normalización y validación de entradas de texto.

Las entradas del usuario son datos no confiables. Estas funciones aplican una
validación común: tipo estricto, normalización de controles y límite de
longitud. No interpretan el contenido ni construyen instrucciones para el
modelo.
"""

from __future__ import annotations

import unicodedata


def normalize_user_text(
    value: object,
    *,
    field_label: str,
    max_length: int,
    required: bool,
) -> str | None:
    """Normaliza controles y valida presencia y longitud.

    Conserva saltos de línea y tabulaciones; elimina controles y caracteres de
    formato invisibles. Devuelve ``None`` para campos opcionales vacíos.
    """
    if value is None:
        if required:
            raise ValueError(f"{field_label} es obligatorio.")
        return None
    if not isinstance(value, str):
        raise ValueError(f"{field_label} debe ser texto.")

    normalized = value.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = "".join(
        char
        for char in normalized
        if char in "\n\t"
        or unicodedata.category(char) not in {"Cc", "Cf"}
    ).strip()

    if not cleaned:
        if required:
            raise ValueError(f"{field_label} no puede estar vacío.")
        return None
    if len(cleaned) > max_length:
        raise ValueError(
            f"{field_label} no puede superar los {max_length} caracteres."
        )
    return cleaned
