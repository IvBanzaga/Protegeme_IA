"""Aplicación FastAPI de ProtegeMe AI.

Expone el estado del servicio y el análisis de mensajes. Los demás
analizadores se incorporarán en etapas posteriores con autorización expresa.
"""

from fastapi import FastAPI

from app.api.analysis import router as analysis_router

APP_VERSION = "0.1.0"

app = FastAPI(
    title="ProtegeMe AI API",
    version=APP_VERSION,
    description="API del prototipo académico ProtegeMe AI (Etapa 3: mensajes).",
)

app.include_router(analysis_router)


@app.get("/api/health", tags=["estado"])
def health() -> dict[str, str]:
    """Devuelve el estado básico del servicio."""
    return {
        "status": "ok",
        "service": "protegeme-ai",
        "version": APP_VERSION,
    }
