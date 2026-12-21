"""Router del análisis de mensajes de ProtegeMe AI."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.core import config
from app.core.protection import get_concurrency_gate
from app.schemas.analysis import AnalysisResult, ContentType
from app.schemas.message import MessageAnalysisRequest
from app.services import cohere_service

router = APIRouter(prefix="/api", tags=["análisis"])

MESSAGE_CONCURRENCY_LIMIT = (
    "El servicio está recibiendo demasiadas solicitudes simultáneas. "
    "Inténtalo de nuevo en unos minutos."
)


@router.post(
    "/analyze/message",
    response_model=AnalysisResult,
    summary="Analiza un mensaje sospechoso",
)
def analyze_message(payload: MessageAnalysisRequest) -> AnalysisResult:
    """Analiza un mensaje de texto mediante el servicio de IA configurado.

    El texto se valida y normaliza antes de llegar al proveedor. No se registra
    su contenido ni se devuelve texto bruto del modelo: solo el contrato
    `AnalysisResult` validado. La concurrency hacia el proveedor está acotada
    por un semáforo en memoria; si no hay cupo, se responde 503 controlado sin
    invocar el servicio.
    """
    settings = config.get_settings()
    gate = get_concurrency_gate(settings.max_concurrent_analyses)
    if not gate.acquire(blocking=False):
        raise HTTPException(status_code=503, detail=MESSAGE_CONCURRENCY_LIMIT)

    try:
        return cohere_service.request_analysis(ContentType.MESSAGE, payload.text)
    except cohere_service.CohereRateLimitError:
        raise HTTPException(
            status_code=429,
            detail=(
                "Se han realizado demasiadas solicitudes en poco tiempo. "
                "Espera un momento e inténtalo de nuevo."
            ),
        ) from None
    except cohere_service.CohereTimeoutError:
        raise HTTPException(
            status_code=504,
            detail=(
                "El análisis está tardando demasiado. "
                "Inténtalo de nuevo en unos minutos."
            ),
        ) from None
    except cohere_service.CohereAuthenticationError:
        raise HTTPException(
            status_code=503,
            detail=(
                "El servicio de análisis no está disponible en este momento. "
                "Inténtalo de nuevo más tarde."
            ),
        ) from None
    except cohere_service.CohereConfigurationError:
        raise HTTPException(
            status_code=503,
            detail=(
                "El servicio de análisis no está disponible en este momento. "
                "Inténtalo de nuevo más tarde."
            ),
        ) from None
    except cohere_service.CohereUnavailableError:
        raise HTTPException(
            status_code=503,
            detail=(
                "El servicio de análisis no está disponible en este momento. "
                "Inténtalo de nuevo más tarde."
            ),
        ) from None
    except cohere_service.CohereInvalidResponseError:
        raise HTTPException(
            status_code=502,
            detail=(
                "El servicio de análisis no devolvió una respuesta válida. "
                "Inténtalo de nuevo más tarde."
            ),
        ) from None
    except cohere_service.CohereServiceError:
        raise HTTPException(
            status_code=502,
            detail=(
                "No se ha podido completar el análisis. "
                "Inténtalo de nuevo más tarde."
            ),
        ) from None
    finally:
        gate.release()
