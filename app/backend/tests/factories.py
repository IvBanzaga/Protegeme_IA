"""Fábricas comunes para las pruebas de los nuevos analizadores."""

from __future__ import annotations

from app.core.config import Settings
from app.schemas.analysis import AnalysisResult, ContentType

FAKE_KEY = "clave-ficticia-de-prueba"
FAKE_BASE_URL = "https://litellm.example/ia/v1"
MODEL = "command-a-03-2025"


def make_settings(**overrides) -> Settings:
    data = {
        "app_env": "test",
        "service_enabled": True,
        "litellm_base_url": FAKE_BASE_URL,
        "litellm_api_key": FAKE_KEY,
        "cohere_model": MODEL,
        "cohere_timeout_seconds": 5.0,
        "cohere_max_tokens": 256,
        "cohere_temperature": 0.2,
        "rate_limit_requests": 100,
        "rate_limit_window_seconds": 60,
        "rate_limit_max_clients": 10_000,
        "rate_limit_client_ip_header": None,
        "max_concurrent_analyses": 4,
        "max_request_body_bytes": 65_536,
        "max_image_upload_bytes": 2_000_000,
    }
    data.update(overrides)
    return Settings(**data)


def make_result(
    content_type: ContentType | str = ContentType.MESSAGE,
    **overrides,
) -> AnalysisResult:
    data = {
        "content_type": content_type,
        "summary": "El contenido no muestra señales claras de fraude.",
        "risk_level": "low",
        "confidence": "medium",
        "signals": [],
        "preventive_actions": ["Verifica el aviso por el canal oficial."],
        "if_already_interacted": [],
        "limitations": ["El análisis es orientativo."],
    }
    data.update(overrides)
    return AnalysisResult.model_validate(data)
