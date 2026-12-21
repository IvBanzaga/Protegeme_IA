r"""Prueba controlada de la integración con LiteLLM (Etapa 2).

Uso, desde `app/backend`:

    .\.venv\Scripts\python.exe scripts\check_cohere.py
    .\.venv\Scripts\python.exe scripts\check_cohere.py --allow-generation

Comprueba, sin exponer secretos:
1. Carga y validación de la configuración.
2. Superficie del cliente HTTP, sin red.
3. Validación Pydantic del contrato (casos válido e inválidos), sin red.
4. Consulta de modelos en el VPS LiteLLM, solo si hay credenciales.
5. Petición de chat real, solo si hay credenciales y se pasa
   `--allow-generation` (consume saldo).

No imprime la clave, cabeceras ni el contenido completo de la respuesta.
Códigos de salida: 0 = correcto, 1 = fallo, 2 = omitido.
"""

from __future__ import annotations

import sys
from pathlib import Path

# Permite ejecutar el script desde cualquier directorio de trabajo.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import httpx
from app.core.config import ConfigurationError, get_settings
from app.schemas.analysis import AnalysisResult, ContentType
from app.services import cohere_service
from pydantic import ValidationError

FIXTURE_TEXT = (
    "Su cuenta será bloqueada hoy. Verifique sus datos en este enlace "
    "para evitar la suspensión."
)

VALID_SAMPLE = {
    "content_type": "message",
    "summary": "Posible intento de phishing con urgencia y enlace externo.",
    "risk_level": "high",
    "confidence": "medium",
    "signals": [
        {
            "name": "Urgencia",
            "evidence": "Amenaza de bloqueo inmediato",
            "explanation": "Busca presionar al destinatario para que actúe sin pensar.",
        }
    ],
    "preventive_actions": ["No abrir el enlace", "Comprobar el aviso en la app oficial"],
    "if_already_interacted": [],
    "limitations": ["No se ha verificado la identidad del remitente"],
}


def _ok(label: str) -> None:
    print(f"[OK] {label}")


def _fail(label: str) -> None:
    print(f"[FALLO] {label}")


def check_settings() -> bool:
    try:
        settings = get_settings()
    except ConfigurationError as exc:
        _fail(f"configuración inválida: {exc}")
        return False

    print(
        "Configuración: "
        f"APP_ENV={settings.app_env} "
        f"service_enabled={settings.service_enabled} "
        f"timeout={settings.cohere_timeout_seconds:g}s "
        f"max_tokens={settings.cohere_max_tokens} "
        f"temperature={settings.cohere_temperature:g}"
    )
    print(
        "LiteLLM: "
        f"base_url={settings.litellm_base_url or '(no configurada)'} "
        f"clave_configurada={'sí' if settings.litellm_api_key else 'no'} "
        f"modelo={settings.cohere_model or '(no configurado)'}"
    )
    _ok("carga y validación de configuración")
    return True


def check_http_surface() -> bool:
    try:
        with httpx.Client(timeout=1.0, follow_redirects=False) as client:
            has_methods = callable(getattr(client, "get", None)) and callable(
                getattr(client, "post", None)
            )
    except Exception:  # noqa: BLE001 - comprobación local sin red
        _fail("no se pudo inicializar httpx.Client")
        return False

    if not has_methods:
        _fail("httpx.Client no expone los métodos esperados")
        return False

    _ok("cliente HTTP: httpx.Client con timeout y sin redirecciones automáticas")
    return True


def check_schema() -> bool:
    try:
        result = AnalysisResult.model_validate(VALID_SAMPLE)
    except ValidationError as exc:
        _fail(f"el ejemplo válido no ha pasado la validación ({exc.error_count()} errores)")
        return False
    _ok(
        "esquema Pydantic acepta el ejemplo válido "
        f"(risk_level={result.risk_level.value}, signals={len(result.signals)})"
    )

    invalid_enum = dict(VALID_SAMPLE, risk_level="unknown")
    try:
        AnalysisResult.model_validate(invalid_enum)
    except ValidationError:
        _ok("esquema Pydantic rechaza un risk_level fuera de la enumeración")
    else:
        _fail("el esquema aceptó un risk_level fuera de la enumeración")
        return False

    extra_field = dict(VALID_SAMPLE, unexpected="valor")
    try:
        AnalysisResult.model_validate(extra_field)
    except ValidationError:
        _ok("esquema Pydantic rechaza campos adicionales")
    else:
        _fail("el esquema aceptó un campo adicional")
        return False

    return True


def check_live(settings, allow_generation: bool = False) -> int:
    if not settings.has_litellm_credentials:
        print(
            "OMITIDO: faltan LITELLM_BASE_URL o LITELLM_API_KEY. "
            "Define las variables en el entorno del backend o en app/.env "
            "y vuelve a ejecutar la prueba. No se ha realizado ninguna llamada de red."
        )
        return 2

    try:
        models = cohere_service.list_chat_models(settings)
    except cohere_service.CohereServiceError as exc:
        _fail(f"consulta de modelos: {type(exc).__name__}: {exc}")
        return 1

    print(f"Modelos de chat disponibles en LiteLLM: {len(models)}")
    if settings.cohere_model:
        available = settings.cohere_model in models
        print(
            f"COHERE_MODEL={'disponible' if available else 'NO disponible en el VPS'}"
        )
        if not available:
            print("Modelos compatibles (máximo 10): " + ", ".join(models[:10]))
            return 1
    else:
        print("Modelos compatibles (máximo 10): " + ", ".join(models[:10]))
        print(
            "OMITIDO: define COHERE_MODEL con uno de los modelos anteriores "
            "para ejecutar la petición de prueba."
        )
        return 2

    if not allow_generation:
        print(
            "OMITIDO: no se ha ejecutado la petición de chat porque consume saldo. "
            "Usa --allow-generation para autorizarla."
        )
        return 2

    try:
        result = cohere_service.request_analysis(
            ContentType.MESSAGE, FIXTURE_TEXT, settings
        )
    except cohere_service.CohereServiceError as exc:
        _fail(f"petición al servicio de IA: {type(exc).__name__}: {exc}")
        return 1

    print(
        "Respuesta validada: "
        f"risk_level={result.risk_level.value} "
        f"confidence={result.confidence.value} "
        f"signals={len(result.signals)} "
        f"preventive_actions={len(result.preventive_actions)} "
        f"limitations={len(result.limitations)}"
    )
    _ok("petición real al servicio de IA y validación del contrato")
    return 0


def main(argv: list[str] | None = None) -> int:
    args = sys.argv[1:] if argv is None else argv
    allow_generation = "--allow-generation" in args

    print("== Prueba de integración con LiteLLM (Etapa 2) ==")
    if not check_settings():
        return 1
    if not check_http_surface():
        return 1
    if not check_schema():
        return 1

    settings = get_settings()
    return check_live(settings, allow_generation=allow_generation)


if __name__ == "__main__":
    sys.exit(main())
