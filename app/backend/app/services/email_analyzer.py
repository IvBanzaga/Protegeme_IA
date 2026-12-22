"""Construcción del contenido de correo enviado al analizador existente.

El correo se pega manualmente. Sus campos y enlaces son datos no confiables:
se normalizan, se extraen los enlaces como texto sin visitarlos y se envían al
servicio de IA dentro del bloque delimitado de contenido no confiable.
"""

from __future__ import annotations

from app.schemas.email import EmailAnalysisRequest
from app.services.url_analyzer import extract_urls


def build_email_analysis_text(payload: EmailAnalysisRequest) -> str:
    """Compone una representación textual estructurada del correo."""
    link_sources = "\n".join(
        part for part in (payload.subject, payload.body, payload.links) if part
    )
    extracted_links = extract_urls(link_sources)

    lines: list[str] = [
        "Correo electrónico aportado por el usuario (datos no verificados):"
    ]
    if payload.sender_name:
        lines.append(f"Nombre visible del remitente: {payload.sender_name}")
    if payload.sender_address:
        lines.append(f"Dirección del remitente: {payload.sender_address}")
    if payload.subject:
        lines.append(f"Asunto: {payload.subject}")

    lines.append("Cuerpo del correo:")
    lines.append(payload.body)

    if payload.links:
        lines.append("Enlaces indicados por el usuario:")
        lines.append(payload.links)

    if extracted_links:
        lines.append(
            "Enlaces detectados en el correo (extraídos como texto, no visitados):"
        )
        lines.extend(f"- {link}" for link in extracted_links)
    else:
        lines.append("No se han detectado enlaces en el correo.")

    lines.append(
        "Nota técnica: no se ha comprobado la autenticación del remitente "
        "(SPF, DKIM ni DMARC) ni se ha visitado ningún enlace."
    )
    return "\n".join(lines)
