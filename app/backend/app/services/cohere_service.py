"""Integración con el VPS OVH (LiteLLM, API OpenAI-compatible) para ProtegeMe AI.

Responsabilidades:
- Inicializar el cliente HTTP con la configuración del backend.
- Consultar los modelos disponibles en el VPS.
- Enviar una petición de chat y validar la respuesta estructurada con Pydantic.

No implementa analizadores ni endpoints. No registra claves, cabeceras ni el
contenido de las peticiones, y no expone el texto bruto del proveedor.
"""

from __future__ import annotations

import json
from typing import Any

import httpx
from pydantic import ValidationError

from app.core.config import Settings, get_settings
from app.schemas.analysis import AnalysisResult, ContentType
from app.services.prompts import (
    EMAIL_ANALYSIS_PROMPT,
    IMAGE_ANALYSIS_PROMPT,
    MESSAGE_ANALYSIS_PROMPT,
    URL_ANALYSIS_PROMPT,
)

_SYSTEM_PROMPTS = {
    ContentType.MESSAGE: MESSAGE_ANALYSIS_PROMPT,
    ContentType.EMAIL: EMAIL_ANALYSIS_PROMPT,
    ContentType.URL: URL_ANALYSIS_PROMPT,
    ContentType.IMAGE: IMAGE_ANALYSIS_PROMPT,
}


class CohereServiceError(RuntimeError):
    """Error controlado del servicio de IA, sin datos sensibles."""


class CohereConfigurationError(CohereServiceError):
    """Falta configuración obligatoria para llamar al servicio de IA."""


class CohereAuthenticationError(CohereServiceError):
    """El servicio de IA ha rechazado las credenciales."""


class CohereRateLimitError(CohereServiceError):
    """Se ha alcanzado el límite de peticiones del servicio de IA."""


class CohereUnavailableError(CohereServiceError):
    """El servicio de IA no está disponible o devolvió un error HTTP no controlado."""


class CohereTimeoutError(CohereServiceError):
    """El servicio de IA no respondió dentro del tiempo configurado."""


class CohereInvalidResponseError(CohereServiceError):
    """La respuesta del proveedor no cumple el contrato esperado."""


def _base_url(settings: Settings) -> str:
    if not settings.litellm_base_url:
        raise CohereConfigurationError(
            "Falta LITELLM_BASE_URL. Configúrala en el entorno del backend "
            "o en app/.env."
        )
    return settings.litellm_base_url


def build_client(settings: Settings | None = None) -> httpx.Client:
    """Crea el cliente HTTP con timeout propio y sin reintentos ni redirecciones."""
    resolved = settings or get_settings()
    _base_url(resolved)
    if not resolved.litellm_api_key:
        raise CohereConfigurationError(
            "Falta LITELLM_API_KEY. Configúrala en el entorno del backend "
            "o en app/.env (nunca la incluyas en el código)."
        )
    return httpx.Client(
        headers={
            "Authorization": f"Bearer {resolved.litellm_api_key}",
            "Accept": "application/json",
        },
        timeout=resolved.cohere_timeout_seconds,
        follow_redirects=False,
    )


def _error_for_status(status_code: int) -> CohereServiceError:
    if status_code in (401, 403):
        return CohereAuthenticationError(
            "El servicio de IA rechazó la autenticación. Revisa LITELLM_API_KEY."
        )
    if status_code == 429:
        return CohereRateLimitError(
            "Se ha alcanzado el límite de peticiones del servicio de IA (HTTP 429)."
        )
    if status_code == 408:
        return CohereTimeoutError(
            "El servicio de IA no respondió dentro del tiempo configurado."
        )
    if status_code >= 500:
        return CohereUnavailableError(
            f"El servicio de IA no está disponible (HTTP {status_code})."
        )
    return CohereUnavailableError(
        f"El servicio de IA devolvió un error HTTP {status_code}."
    )


def _translate_error(exc: Exception) -> CohereServiceError:
    """Convierte errores HTTP en errores controlados sin filtrar detalles."""
    if isinstance(exc, httpx.HTTPStatusError):
        return _error_for_status(exc.response.status_code)
    if isinstance(exc, httpx.TimeoutException):
        return CohereTimeoutError(
            "El servicio de IA no respondió dentro del tiempo configurado."
        )
    if isinstance(exc, httpx.RequestError):
        return CohereUnavailableError(
            "No se ha podido conectar con el servicio de IA."
        )
    return CohereUnavailableError("Error de comunicación con el servicio de IA.")


def _request_json(
    client: httpx.Client,
    method: str,
    url: str,
    **kwargs: Any,
) -> dict[str, Any]:
    try:
        response = client.request(method, url, **kwargs)
        response.raise_for_status()
    except (httpx.HTTPStatusError, httpx.TimeoutException, httpx.RequestError) as exc:
        raise _translate_error(exc) from None

    try:
        payload = response.json()
    except ValueError:
        raise CohereInvalidResponseError(
            "El servicio de IA no devolvió un JSON válido."
        ) from None
    if not isinstance(payload, dict):
        raise CohereInvalidResponseError(
            "El servicio de IA no devolvió un objeto JSON."
        )
    return payload


def list_chat_models(settings: Settings | None = None) -> list[str]:
    """Devuelve los nombres de los modelos de chat disponibles en LiteLLM."""
    resolved = settings or get_settings()
    base_url = _base_url(resolved)
    with build_client(resolved) as client:
        payload = _request_json(client, "GET", f"{base_url}/models")

    data = payload.get("data")
    if not isinstance(data, list):
        raise CohereInvalidResponseError(
            "El servicio de IA no devolvió la lista de modelos esperada."
        )
    models = {
        item["id"]
        for item in data
        if isinstance(item, dict)
        and isinstance(item.get("id"), str)
        and item["id"].strip()
    }
    return sorted(models)


def _extract_text(payload: dict[str, Any]) -> str:
    """Extrae el texto del primer mensaje de una respuesta OpenAI-compatible."""
    choices = payload.get("choices")
    if (
        not isinstance(choices, list)
        or not choices
        or not isinstance(choices[0], dict)
    ):
        raise CohereInvalidResponseError(
            "El servicio de IA no devolvió opciones utilizables."
        )

    choice = choices[0]
    finish_reason = choice.get("finish_reason")
    if finish_reason in {"length", "max_tokens", "MAX_TOKENS"}:
        raise CohereInvalidResponseError(
            "La respuesta se truncó por el límite de tokens configurado."
        )

    message = choice.get("message")
    if not isinstance(message, dict):
        raise CohereInvalidResponseError(
            "El servicio de IA no devolvió un mensaje utilizable."
        )
    content = message.get("content")
    if isinstance(content, str):
        text = content
    elif isinstance(content, list):
        parts = [
            part["text"]
            for part in content
            if isinstance(part, dict) and isinstance(part.get("text"), str)
        ]
        text = "".join(parts)
    else:
        text = ""

    if not text.strip():
        raise CohereInvalidResponseError(
            "El servicio de IA no devolvió texto utilizable."
        )
    return text


# Signos angulares que pueden actuar como delimitadores: ASCII, ancho
# completo, formas pequeñas y de presentación vertical, matemáticos, CJK,
# comillas/ornamentos angulares y otros corchetes angulares Unicode. Se escapan
# todos a entidades HTML; así las variantes de la etiqueta con atributos,
# barras simples o dobles, espacios, mayúsculas o caracteres invisibles quedan
# neutralizadas sin introducir delimitadores nuevos. El conjunto es explícito
# y finito (27 pares / 54 signos en esta ronda); los signos no listados no se
# transforman (ver riesgo residual).
_ANGLE_BRACKET_TABLE = str.maketrans(
    {
        # ASCII
        "<": "&lt;",
        ">": "&gt;",
        # Ancho completo, formas pequeñas y de presentación vertical
        "＜": "&lt;",
        "＞": "&gt;",
        "﹤": "&lt;",
        "﹥": "&gt;",
        "︽": "&lt;",
        "︾": "&gt;",
        "︿": "&lt;",
        "﹀": "&gt;",
        # Matemáticos
        "⟨": "&lt;",
        "⟩": "&gt;",
        "⟪": "&lt;",
        "⟫": "&gt;",
        # CJK y comillas/ornamentos angulares
        "〈": "&lt;",
        "〉": "&gt;",
        "《": "&lt;",
        "》": "&gt;",
        "«": "&lt;",
        "»": "&gt;",
        "‹": "&lt;",
        "›": "&gt;",
        "〈": "&lt;",
        "〉": "&gt;",
        "❬": "&lt;",
        "❭": "&gt;",
        "❮": "&lt;",
        "❯": "&gt;",
        "❰": "&lt;",
        "❱": "&gt;",
        # Otros corchetes angulares Unicode
        "⦑": "&lt;",
        "⦒": "&gt;",
        "⧼": "&lt;",
        "⧽": "&gt;",
        # Pares adicionales O-15 solicitados por la cuarta auditoría
        "⟦": "&lt;",
        "⟧": "&gt;",
        "⦅": "&lt;",
        "⦆": "&gt;",
        "⦇": "&lt;",
        "⦈": "&gt;",
        "⦉": "&lt;",
        "⦊": "&gt;",
        "⦕": "&lt;",
        "⦖": "&gt;",
        "⸢": "&lt;",
        "⸣": "&gt;",
        "⁅": "&lt;",
        "⁆": "&gt;",
        "⌜": "&lt;",
        "⌝": "&gt;",
        "⌞": "&lt;",
        "⌟": "&gt;",
        "⟬": "&lt;",
        "⟭": "&gt;",
    }
)


def _escape_untrusted_tags(text: str) -> str:
    """Neutraliza cualquier intento de etiqueta delimitadora en el contenido.

    Escapa los signos angulares ASCII y el conjunto explícito y finito de
    signos angulares Unicode equivalentes (ancho completo, formas
    pequeñas/verticales, matemáticos, CJK, comillas, ornamentos y corchetes
    Unicode adicionales como los pares O-15). El delimitador real sólo existe
    fuera del bloque que construye el backend; dentro del contenido no debe
    quedar ninguno de esos caracteres que el modelo pueda interpretar como
    apertura o cierre, aunque la etiqueta incluya atributos, barras simples o
    dobles, mayúsculas, espacios o controles. La sustitución es determinista y
    usa entidades HTML que no introducen nuevos ángulos; el resto del mensaje
    se conserva comprensible.

    Es una capa de defensa en profundidad y no sustituye a las instrucciones
    del sistema ni a la validación estructural de salida frente a inyección
    semántica. Los signos Unicode no incluidos en la tabla no se transforman.
    """
    return text.translate(_ANGLE_BRACKET_TABLE)


def request_analysis(
    content_type: ContentType,
    text: str,
    settings: Settings | None = None,
) -> AnalysisResult:
    """Envía contenido no confiable al servicio de IA y valida la respuesta.

    El texto se delimita como dato no confiable. El tipo de contenido lo fija
    el backend (no se confía en el valor devuelto por el modelo) y la respuesta
    se valida con Pydantic antes de devolverla. No se envía response_format:
    el JSON se exige en las instrucciones y se valida de forma estricta.
    """
    resolved = settings or get_settings()
    if not resolved.cohere_model:
        raise CohereConfigurationError(
            "Falta COHERE_MODEL. Indica un modelo disponible en el VPS."
        )
    base_url = _base_url(resolved)
    safe_text = _escape_untrusted_tags(text)
    system_prompt = _SYSTEM_PROMPTS.get(content_type, MESSAGE_ANALYSIS_PROMPT)
    messages = [
        {"role": "system", "content": system_prompt},
        {
            "role": "user",
            "content": (
                f"Tipo de contenido: {content_type.value}\n"
                "<contenido_no_confiable>\n"
                f"{safe_text}\n"
                "</contenido_no_confiable>"
            ),
        },
    ]

    with build_client(resolved) as client:
        payload = _request_json(
            client,
            "POST",
            f"{base_url}/chat/completions",
            json={
                "model": resolved.cohere_model,
                "messages": messages,
                "max_tokens": resolved.cohere_max_tokens,
                "temperature": resolved.cohere_temperature,
            },
        )

    raw_text = _extract_text(payload)
    try:
        analysis_payload = json.loads(raw_text)
    except json.JSONDecodeError:
        raise CohereInvalidResponseError(
            "El servicio de IA no devolvió un JSON válido."
        ) from None
    if not isinstance(analysis_payload, dict):
        raise CohereInvalidResponseError(
            "La respuesta del servicio de IA no es un objeto JSON."
        )

    # El tipo de contenido es un dato del backend, no una inferencia del modelo.
    analysis_payload["content_type"] = content_type.value

    try:
        return AnalysisResult.model_validate(analysis_payload)
    except ValidationError:
        raise CohereInvalidResponseError(
            "La respuesta del servicio de IA no cumple el contrato esperado."
        ) from None
