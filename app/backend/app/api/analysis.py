"""Router de análisis de ProtegeMe AI.

Expone el análisis de mensajes, correos electrónicos, enlaces y capturas de
pantalla. Todos comparten el mismo contrato de salida ``AnalysisResult``, el
servicio LiteLLM/Cohere y los controles de concurrencia, límite de cuerpo,
interruptor de servicio y limitación de frecuencia.
"""

from __future__ import annotations

from fastapi import APIRouter, File, HTTPException, Request, UploadFile
from starlette.formparsers import MultiPartParser

from app.core import config
from app.core.config import MAX_IMAGE_UPLOAD_BYTES_LIMIT
from app.core.protection import (
    IMAGE_GATE_HELD_STATE_KEY,
    MESSAGE_CONCURRENCY_LIMIT,
    get_analysis_concurrency_gate,
    get_image_concurrency_gate,
)
from app.schemas.analysis import AnalysisResult, ContentType
from app.schemas.email import EmailAnalysisRequest
from app.schemas.message import MessageAnalysisRequest
from app.schemas.url import UrlAnalysisRequest
from app.services import cohere_service, ocr_service
from app.services.email_analyzer import build_email_analysis_text
from app.services.url_analyzer import (
    analyze_url as analyze_url_structure,
    build_url_analysis_text,
    merge_local_findings,
)

router = APIRouter(prefix="/api", tags=["análisis"])

# Mantener la imagen recibida por multipart en memoria durante su parseo.
# El guard limita el cuerpo completo y el endpoint limita el archivo.
MultiPartParser.spool_max_size = MAX_IMAGE_UPLOAD_BYTES_LIMIT + 1

IMAGE_TOO_LARGE = (
    "La imagen supera el tamaño máximo permitido. "
    "Reduce su tamaño e inténtalo de nuevo."
)
IMAGE_UNSUPPORTED = (
    "El formato de la imagen no es compatible. "
    "Usa una imagen PNG, JPEG o WebP."
)
IMAGE_INVALID = (
    "La imagen no es válida o está dañada. "
    "Prueba con otra captura."
)
IMAGE_OCR_EMPTY = (
    "No se ha podido leer texto en la imagen. "
    "Prueba con una captura más nítida y con letras más grandes."
)
IMAGE_OCR_TOO_LONG = (
    "El texto detectado en la imagen es demasiado largo para analizarlo. "
    "Recorta la captura o reduce el contenido."
)
IMAGE_OCR_UNAVAILABLE = (
    "El lector de texto de imágenes no está disponible en este momento. "
    "Inténtalo de nuevo más tarde."
)
IMAGE_OCR_ERROR = (
    "No se ha podido extraer el texto de la imagen. "
    "Prueba con otra captura."
)

EMAIL_LIMITATION = (
    "La identidad del remitente no se ha verificado técnicamente "
    "(SPF, DKIM o DMARC) y los enlaces no se han visitado."
)
URL_LIMITATION = (
    "La comprobación es solo textual: no se ha visitado la URL "
    "ni se ha consultado su reputación."
)
IMAGE_LIMITATION = (
    "El texto se ha extraído mediante OCR a partir de una imagen "
    "y puede contener errores de lectura."
)


def _acquire_gate(gate_getter):
    settings = config.get_settings()
    gate = gate_getter(settings.max_concurrent_analyses)
    if not gate.acquire(blocking=False):
        raise HTTPException(status_code=503, detail=MESSAGE_CONCURRENCY_LIMIT)
    return gate


def _acquire_analysis_gate():
    return _acquire_gate(get_analysis_concurrency_gate)


def _acquire_image_gate():
    return _acquire_gate(get_image_concurrency_gate)


def _provider_http_error(exc: cohere_service.CohereServiceError) -> HTTPException:
    if isinstance(exc, cohere_service.CohereRateLimitError):
        return HTTPException(
            status_code=429,
            detail=(
                "Se han realizado demasiadas solicitudes en poco tiempo. "
                "Espera un momento e inténtalo de nuevo."
            ),
        )
    if isinstance(exc, cohere_service.CohereTimeoutError):
        return HTTPException(
            status_code=504,
            detail=(
                "El análisis está tardando demasiado. "
                "Inténtalo de nuevo en unos minutos."
            ),
        )
    if isinstance(
        exc,
        (
            cohere_service.CohereAuthenticationError,
            cohere_service.CohereConfigurationError,
            cohere_service.CohereUnavailableError,
        ),
    ):
        return HTTPException(
            status_code=503,
            detail=(
                "El servicio de análisis no está disponible en este momento. "
                "Inténtalo de nuevo más tarde."
            ),
        )
    if isinstance(exc, cohere_service.CohereInvalidResponseError):
        return HTTPException(
            status_code=502,
            detail=(
                "El servicio de análisis no devolvió una respuesta válida. "
                "Inténtalo de nuevo más tarde."
            ),
        )
    return HTTPException(
        status_code=502,
        detail=(
            "No se ha podido completar el análisis. "
            "Inténtalo de nuevo más tarde."
        ),
    )


def _call_provider(content_type: ContentType, text: str) -> AnalysisResult:
    try:
        return cohere_service.request_analysis(content_type, text)
    except cohere_service.CohereServiceError as exc:
        raise _provider_http_error(exc) from None


def _run_provider_analysis(
    content_type: ContentType,
    text: str,
) -> AnalysisResult:
    gate = _acquire_analysis_gate()
    try:
        return _call_provider(content_type, text)
    finally:
        gate.release()


def _ensure_limitation(
    result: AnalysisResult,
    limitation: str,
) -> AnalysisResult:
    """Garantiza una advertencia de alcance en la respuesta del modelo."""
    limitations = list(result.limitations)
    needle = limitation.casefold()
    if any(needle in item.casefold() for item in limitations):
        return result
    if len(limitations) < 10:
        limitations.append(limitation)
    else:
        limitations[-1] = limitation
    return AnalysisResult.model_validate(
        {
            **result.model_dump(),
            "limitations": limitations,
        }
    )


def _image_http_error(exc: Exception) -> HTTPException:
    if isinstance(exc, ocr_service.ImageTooLargeError):
        return HTTPException(status_code=413, detail=IMAGE_TOO_LARGE)
    if isinstance(exc, ocr_service.UnsupportedImageTypeError):
        return HTTPException(status_code=415, detail=IMAGE_UNSUPPORTED)
    if isinstance(exc, ocr_service.InvalidImageError):
        return HTTPException(status_code=422, detail=IMAGE_INVALID)
    if isinstance(exc, ocr_service.OcrNoTextError):
        return HTTPException(status_code=422, detail=IMAGE_OCR_EMPTY)
    if isinstance(exc, ocr_service.OcrTextTooLongError):
        return HTTPException(status_code=422, detail=IMAGE_OCR_TOO_LONG)
    if isinstance(exc, ocr_service.OcrUnavailableError):
        return HTTPException(status_code=503, detail=IMAGE_OCR_UNAVAILABLE)
    return HTTPException(status_code=422, detail=IMAGE_OCR_ERROR)


@router.post(
    "/analyze/message",
    response_model=AnalysisResult,
    summary="Analiza un mensaje sospechoso",
)
def analyze_message(payload: MessageAnalysisRequest) -> AnalysisResult:
    """Analiza un mensaje de texto mediante el servicio de IA configurado.

    El texto se valida y normaliza antes de llegar al proveedor. No se registra
    su contenido ni se devuelve texto bruto del modelo: solo el contrato
    `AnalysisResult` validado. La concurrencia hacia el proveedor está acotada
    por un semáforo en memoria; si no hay cupo, se responde 503 controlado sin
    invocar el servicio.
    """
    return _run_provider_analysis(ContentType.MESSAGE, payload.text)


@router.post(
    "/analyze/email",
    response_model=AnalysisResult,
    summary="Analiza un correo electrónico sospechoso",
)
def analyze_email(payload: EmailAnalysisRequest) -> AnalysisResult:
    """Analiza un correo pegado manualmente: remitente, asunto, cuerpo y enlaces.

    Los enlaces se extraen como texto y no se visitan. La autenticación del
    remitente no se comprueba técnicamente. Se aplica el mismo contrato de
    salida y los mismos controles que en el análisis de mensajes.
    """
    text = build_email_analysis_text(payload)
    result = _run_provider_analysis(ContentType.EMAIL, text)
    return _ensure_limitation(result, EMAIL_LIMITATION)


@router.post(
    "/analyze/url",
    response_model=AnalysisResult,
    summary="Comprueba un enlace sin visitarlo",
)
def analyze_url(payload: UrlAnalysisRequest) -> AnalysisResult:
    """Analiza una URL como texto, sin conexiones contra el destino.

    Se combinan comprobaciones estructurales locales (esquema, dominio,
    subdominios, IP, puerto, acortadores, imitación de marcas) con la
    interpretación del servicio de IA. Nunca se abre ni se resuelve la URL.
    """
    local_analysis = analyze_url_structure(payload.url)
    text = build_url_analysis_text(local_analysis)
    result = _run_provider_analysis(ContentType.URL, text)
    merged = merge_local_findings(result, local_analysis)
    return _ensure_limitation(merged, URL_LIMITATION)


@router.post(
    "/analyze/image",
    response_model=AnalysisResult,
    summary="Analiza una captura de pantalla mediante OCR",
)
def analyze_image(
    request: Request,
    image: UploadFile = File(...),
) -> AnalysisResult:
    """Valida una imagen en memoria, extrae su texto con OCR y lo analiza.

    Se aceptan PNG, JPEG y WebP comprobados por firma de bytes, con límite de
    tamaño y dimensiones. La imagen no se guarda ni se ejecuta; el texto OCR se
    envía al proveedor como contenido no confiable.

    El cupo de concurrencia de imágenes (independiente del cupo de análisis
    JSON, R-34) lo mantiene el middleware desde antes de leer el cuerpo y de
    que FastAPI parsee el multipart (H-10); el endpoint lo respeta y, si se
    invoca sin ese middleware, adquiere el cupo de imagen como respaldo. La
    lectura acotada, la validación/decodificación de la imagen, el OCR y la
    llamada al proveedor se ejecutan dentro del cupo y fuera del bucle de
    eventos (endpoint síncrono). El semáforo se libera siempre en ``finally``,
    también ante errores de lectura, validación, OCR, proveedor, cancelación o
    desconexión.
    """
    settings = config.get_settings()
    gate = None
    if not getattr(request.state, IMAGE_GATE_HELD_STATE_KEY, False):
        gate = _acquire_image_gate()
    try:
        try:
            raw = image.file.read(settings.max_image_upload_bytes + 1)
        finally:
            try:
                image.file.close()
            except OSError:
                pass

        if not isinstance(raw, (bytes, bytearray)) or not raw:
            raise HTTPException(status_code=422, detail=IMAGE_INVALID)
        raw_bytes = bytes(raw)
        if len(raw_bytes) > settings.max_image_upload_bytes:
            raise HTTPException(status_code=413, detail=IMAGE_TOO_LARGE)

        try:
            ocr_service.validate_image_bytes(
                raw_bytes,
                max_bytes=settings.max_image_upload_bytes,
            )
        except ocr_service.ImageValidationError as exc:
            raise _image_http_error(exc) from None

        try:
            extracted_text = ocr_service.extract_text(raw_bytes)
        except ocr_service.OcrError as exc:
            raise _image_http_error(exc) from None

        text = ocr_service.build_image_analysis_text(extracted_text)
        result = _call_provider(ContentType.IMAGE, text)
    finally:
        if gate is not None:
            gate.release()

    return _ensure_limitation(result, IMAGE_LIMITATION)
