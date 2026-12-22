import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
import ToolLayout from './ToolLayout.jsx';
import {
  MAX_IMAGE_BYTES,
  analyzeImage,
  validateImageFile,
} from '../lib/analysis.js';

const ERROR_OVERRIDES = {
  413: 'La imagen supera el tamaño máximo permitido (2 MB). Reduce su tamaño e inténtalo de nuevo.',
  415: 'El formato de la imagen no es compatible. Usa una imagen PNG, JPEG o WebP.',
  422: 'No se ha podido leer la imagen o extraer texto de ella. Comprueba que sea una captura válida, nítida y con texto legible.',
  503: 'El lector de texto de imágenes o el servicio de análisis no está disponible en este momento. Inténtalo de nuevo más tarde.',
};

const SCOPE_ITEMS = [
  'Formatos admitidos: PNG, JPEG o WebP.',
  'Tamaño máximo permitido: 2 MB.',
  'Usa capturas nítidas y con texto legible para mejorar el OCR.',
  'Recorta o tapa datos personales que no necesites analizar.',
];

function formatSize(bytes) {
  if (bytes >= 1_000_000) {
    return `${(bytes / 1_000_000).toFixed(1)} MB`;
  }
  const kilobytes = Math.max(1, Math.round(bytes / 1024));
  return `${kilobytes} KB`;
}

export default function ImageAnalyzer({ onBack }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);
  const resultAnchorRef = useRef(null);

  useEffect(() => {
    fileInputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!file || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') {
      setPreviewUrl(null);
      return undefined;
    }
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    return () => {
      if (typeof URL.revokeObjectURL === 'function') {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [file]);

  useEffect(() => {
    if (result && resultAnchorRef.current?.scrollIntoView) {
      resultAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [result]);

  function clearForm() {
    setFile(null);
    setError(null);
    setResult(null);
    setIsDragging(false);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.focus();
    }
  }

  function selectFile(nextFile) {
    if (!nextFile) {
      return;
    }
    setFile(nextFile);
    setError(null);
    setResult(null);
  }

  function handleFileChange(event) {
    selectFile(event.target.files?.[0] ?? null);
  }

  function handleDragOver(event) {
    event.preventDefault();
    if (!isLoading) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event) {
    event.preventDefault();
    setIsDragging(false);
  }

  function handleDrop(event) {
    event.preventDefault();
    setIsDragging(false);
    if (isLoading) {
      return;
    }
    const droppedFile = event.dataTransfer?.files?.[0] ?? null;
    if (droppedFile) {
      selectFile(droppedFile);
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) {
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      setError(validationError);
      setResult(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const outcome = await analyzeImage(file, {
        errorOverrides: ERROR_OVERRIDES,
      });
      if (outcome.error) {
        setError(outcome.error);
      } else {
        setResult(outcome.result);
      }
    } catch {
      setError(
        'No se ha podido completar el análisis. Inténtalo de nuevo más tarde.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <ToolLayout
      icon="image"
      category="Análisis de capturas"
      titleId="image-title"
      title="Analiza una captura de pantalla"
      description="Sube una captura de un mensaje, correo, SMS o conversación. Intentaremos leer su texto con OCR y revisar posibles señales de fraude."
      privacyNotice="La imagen se procesa en memoria, no se guarda en esta aplicación y el texto extraído se envía al proveedor de IA para su análisis. El OCR puede leer mal letras, números o enlaces, por lo que el resultado es orientativo: no confirma por sí solo que el contenido sea fraudulento ni seguro. Formatos admitidos: PNG, JPEG o WebP, hasta 2 MB."
      scopeTitle="Requisitos de la imagen"
      scopeItems={SCOPE_ITEMS}
      onBack={onBack}
      result={
        result && (
          <div ref={resultAnchorRef} className="result-anchor">
            <AnalysisResult
              result={result}
              onAnalyzeAnother={clearForm}
              onBack={onBack}
              analyzeAnotherLabel="Analizar otra captura"
            />
          </div>
        )
      }
    >
      <form
        className="analyzer-form"
        onSubmit={handleSubmit}
        aria-busy={isLoading}
        noValidate
      >
        <div className="field-group">
          <div className="field-label-row">
            <label htmlFor="image-file" className="field-label">
              Captura de pantalla
            </label>
            <span className="required-label">Obligatorio</span>
          </div>

          <div
            className={`upload-dropzone${isDragging ? ' upload-dropzone--dragging' : ''}${
              file ? ' upload-dropzone--selected' : ''
            }`}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
          >
            <input
              ref={fileInputRef}
              id="image-file"
              className="file-input-native"
              type="file"
              accept="image/png,image/jpeg,image/webp"
              onChange={handleFileChange}
              aria-describedby="image-help"
              aria-required="true"
              disabled={isLoading}
            />
            <div className="upload-dropzone-content">
              <span className="upload-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" focusable="false">
                  <path d="M12 16V6m0 0-4 4m4-4 4 4" />
                  <path d="M4 16.5v1a2.5 2.5 0 0 0 2.5 2.5h11a2.5 2.5 0 0 0 2.5-2.5v-1" />
                </svg>
              </span>
              <p className="upload-primary-copy">
                Arrastra una imagen aquí o{' '}
                <span className="upload-action-link">selecciónala desde tu dispositivo</span>
              </p>
              <p className="upload-meta-copy">
                PNG, JPEG o WebP · Tamaño máximo: {MAX_IMAGE_BYTES / 1_000_000} MB
              </p>
            </div>
          </div>

          <p id="image-help" className="field-help">
            Usa una captura nítida y con letras legibles. Tamaño máximo:{' '}
            {MAX_IMAGE_BYTES / 1_000_000} MB. El texto de una captura puede contener
            datos personales; evita subir información que no sea necesaria.
          </p>

          {file && (
            <div className="selected-file-card">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Vista previa de la captura seleccionada"
                  className="selected-file-thumb"
                />
              )}
              <div className="selected-file-info">
                <p className="selected-file">
                  Archivo seleccionado: {file.name || 'captura'} ({formatSize(file.size)})
                </p>
                <p className="selected-file-note">
                  Lista para extraer el texto mediante OCR en el servidor.
                </p>
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="error-message" role="alert">
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <circle cx="10" cy="10" r="8" />
              <path d="M10 6.5v4.5M10 13.8h.01" />
            </svg>
            <p>{error}</p>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="primary-button" disabled={isLoading}>
            {isLoading ? 'Analizando…' : 'Analizar captura'}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={clearForm}
            disabled={isLoading || (!file && !result && !error)}
          >
            Limpiar
          </button>
        </div>

        {isLoading && (
          <div className="loading-status" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <span>
              Extrayendo el texto de la imagen y analizándolo. Esto puede tardar unos
              segundos…
            </span>
          </div>
        )}
      </form>
    </ToolLayout>
  );
}
