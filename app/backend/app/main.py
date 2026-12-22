"""Aplicación FastAPI de ProtegeMe AI.

Expone el estado del servicio y los análisis de mensajes, correos
electrónicos, enlaces y capturas de pantalla.
"""

from __future__ import annotations

from fastapi import FastAPI

from app.api.analysis import router as analysis_router
from app.core import config
from app.core.config import Settings
from app.core.guard import RequestGuardMiddleware

APP_VERSION = "0.1.0"


def health() -> dict[str, str]:
    """Devuelve el estado básico del servicio."""
    return {
        "status": "ok",
        "service": "protegeme-ai",
        "version": APP_VERSION,
    }


def create_app(settings: Settings | None = None) -> FastAPI:
    """Construye la aplicación con la documentación y protección adecuadas.

    En producción (`APP_ENV=production`) se desactivan `/docs`, `/redoc` y
    `/openapi.json`. El middleware de protección aplica el límite de cuerpo,
    el interruptor `SERVICE_ENABLED` y la limitación de frecuencia.
    """
    resolved = settings if settings is not None else config.get_settings()
    docs_enabled = not resolved.is_production
    settings_getter = (lambda: settings) if settings is not None else None

    application = FastAPI(
        title="ProtegeMe AI API",
        version=APP_VERSION,
        description=(
            "API del prototipo académico ProtegeMe AI: análisis de mensajes, "
            "correos electrónicos, enlaces y capturas de pantalla."
        ),
        docs_url="/docs" if docs_enabled else None,
        redoc_url="/redoc" if docs_enabled else None,
        openapi_url="/openapi.json" if docs_enabled else None,
    )
    application.add_middleware(
        RequestGuardMiddleware,
        settings_getter=settings_getter,
    )
    application.include_router(analysis_router)
    application.add_api_route("/api/health", health, methods=["GET"], tags=["estado"])
    return application


app = create_app()
