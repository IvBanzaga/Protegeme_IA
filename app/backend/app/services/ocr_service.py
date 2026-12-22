"""Validación de imágenes y extracción local de texto mediante OCR.

El OCR se ejecuta en memoria con RapidOCR + ONNXRuntime y modelos incluidos en
la dependencia (sin descargas de red en tiempo de ejecución ni servicios
externos). No se escribe la imagen en disco, no se ejecuta su contenido y no se
registra el texto extraído.

La validación comprueba tamaño, firma real de bytes (PNG, JPEG o WebP) y
decodificación con Pillow. Cualquier error se traduce a excepciones propias
que el endpoint convierte en respuestas estáticas sin trazas internas.
"""

from __future__ import annotations

import io
import threading
import unicodedata
import warnings
from typing import Any

from PIL import Image, UnidentifiedImageError

from app.core.config import DEFAULT_MAX_IMAGE_UPLOAD_BYTES

MAX_OCR_TEXT_LENGTH = 5_000
MAX_IMAGE_PIXELS = 16_000_000
MAX_IMAGE_SIDE = 8_192
ALLOWED_IMAGE_FORMATS = ("PNG", "JPEG", "WEBP")

_engine_lock = threading.Lock()
_inference_lock = threading.Lock()
_engine: Any | None = None


class ImageValidationError(RuntimeError):
    """La imagen no supera la validación de entrada."""


class UnsupportedImageTypeError(ImageValidationError):
    """El contenido no corresponde a PNG, JPEG ni WebP."""


class InvalidImageError(ImageValidationError):
    """La imagen está dañada o tiene dimensiones no permitidas."""


class ImageTooLargeError(ImageValidationError):
    """La imagen supera el tamaño máximo configurado."""


class OcrError(RuntimeError):
    """Error controlado del OCR, sin datos sensibles."""


class OcrUnavailableError(OcrError):
    """El motor OCR no está instalado o no se ha podido inicializar."""


class OcrNoTextError(OcrError):
    """El OCR no ha encontrado texto utilizable en la imagen."""


class OcrTextTooLongError(OcrError):
    """El texto extraído supera el límite permitido para el análisis."""


class OcrProcessingError(OcrError):
    """El OCR echó un error controlado durante el procesamiento."""


def _detect_format(data: bytes) -> str | None:
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "PNG"
    if len(data) >= 3 and data[:3] == b"\xff\xd8\xff":
        return "JPEG"
    if (
        len(data) >= 12
        and data[:4] == b"RIFF"
        and data[8:12] == b"WEBP"
    ):
        return "WEBP"
    return None


def validate_image_bytes(
    data: bytes,
    *,
    max_bytes: int = DEFAULT_MAX_IMAGE_UPLOAD_BYTES,
) -> str:
    """Valida tamaño, firma real y decodificación de la imagen en memoria."""
    if not isinstance(data, (bytes, bytearray)):
        raise InvalidImageError("La imagen no tiene un formato de bytes válido.")
    raw = bytes(data)
    if len(raw) > max_bytes:
        raise ImageTooLargeError("La imagen supera el tamaño máximo permitido.")
    if not raw:
        raise InvalidImageError("La imagen está vacía.")

    detected_format = _detect_format(raw)
    if detected_format is None:
        raise UnsupportedImageTypeError(
            "El contenido no corresponde a una imagen PNG, JPEG o WebP."
        )

    try:
        with warnings.catch_warnings():
            warnings.simplefilter("error", Image.DecompressionBombWarning)
            with Image.open(io.BytesIO(raw)) as image:
                if image.format != detected_format:
                    raise InvalidImageError(
                        "El formato declarado no coincide con el contenido."
                    )
                width, height = image.size
                if (
                    width <= 0
                    or height <= 0
                    or width > MAX_IMAGE_SIDE
                    or height > MAX_IMAGE_SIDE
                    or width * height > MAX_IMAGE_PIXELS
                ):
                    raise InvalidImageError(
                        "Las dimensiones de la imagen no son válidas."
                    )
                image.load()
    except (Image.DecompressionBombError, Image.DecompressionBombWarning) as exc:
        raise InvalidImageError(
            "Las dimensiones de la imagen no son válidas."
        ) from exc
    except (UnidentifiedImageError, OSError, ValueError, SyntaxError) as exc:
        raise InvalidImageError("La imagen no es válida o está dañada.") from exc

    return detected_format


def _get_engine() -> Any:
    """Inicializa RapidOCR una sola vez por proceso, sin importarlo al arrancar."""
    global _engine
    if _engine is not None:
        return _engine
    with _engine_lock:
        if _engine is not None:
            return _engine
        try:
            from rapidocr import RapidOCR
        except Exception:
            raise OcrUnavailableError(
                "El motor OCR no está disponible en este entorno."
            ) from None
        try:
            _engine = RapidOCR(
                params={
                    "Global.log_level": "error",
                }
            )
        except Exception:
            raise OcrUnavailableError(
                "El motor OCR no se ha podido inicializar."
            ) from None
        return _engine


def _normalize_ocr_text(lines: list[str]) -> str:
    raw = "\n".join(lines)
    normalized = raw.replace("\r\n", "\n").replace("\r", "\n")
    cleaned = "".join(
        char
        for char in normalized
        if char in "\n\t"
        or unicodedata.category(char) not in {"Cc", "Cf"}
    ).strip()
    return cleaned


def extract_text(data: bytes) -> str:
    """Extrae texto de una imagen ya validada, en memoria."""
    try:
        engine = _get_engine()
    except OcrUnavailableError:
        raise

    try:
        # Una sola inferencia a la vez sobre la instancia compartida: evita
        # estados internos no seguros ante peticiones concurrentes.
        with _inference_lock:
            result = engine(bytes(data))
    except Exception:
        raise OcrProcessingError(
            "No se ha podido procesar la imagen con el OCR."
        ) from None

    if isinstance(result, tuple) and result and hasattr(result[0], "txts"):
        result = result[0]

    txts = getattr(result, "txts", None)
    if txts is None:
        raise OcrNoTextError("No se ha detectado texto en la imagen.")
    if isinstance(txts, str):
        raw_lines = [txts]
    else:
        raw_lines = [
            str(item).strip()
            for item in txts
            if isinstance(item, str) and item.strip()
        ]

    cleaned = _normalize_ocr_text(raw_lines)
    if not cleaned:
        raise OcrNoTextError("No se ha detectado texto utilizable en la imagen.")
    if len(cleaned) > MAX_OCR_TEXT_LENGTH:
        raise OcrTextTooLongError(
            "El texto extraído supera el límite permitido."
        )
    return cleaned


def build_image_analysis_text(ocr_text: str) -> str:
    """Texto que se envía al modelo como contenido no confiable."""
    return (
        "Texto extraído mediante OCR de una captura de pantalla "
        "(puede contener errores de lectura):\n"
        f"{ocr_text}"
    )
