"""Router del análisis de mensajes de ProtegeMe AI."""

from __future__ import annotations

from fastapi import APIRouter, HTTPException

from app.schemas.analysis import AnalysisResult, ContentType
from app.schemas.message import MessageAnalysisRequest
from app.services import cohere_service

router = APIRouter(prefix="/api", tags=["análisis"])


@router.post(
    "/analyze/message",
    response_model=AnalysisResult,
    summary="Analiza un mensaje sospechoso",
)
def analyze_message(payload: MessageAnalysisRequest) -> AnalysisResult:
    """Analiza un mensaje de texto mediante el servicio de IA configurado.

    El texto se valida y normaliza antes de llegar al proveedor. No se registra
    su contenido ni se devuelve texto bruto del modelo: solo el contrato
    `AnalysisResult` validado.
    """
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
