import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
import ToolLayout from './ToolLayout.jsx';
import {
  MAX_IMAGE_BYTES,
  analyzeImage,
  validateImageFile,
} from '../lib/analysis.js';
import { buildImageInputSummary } from '../lib/history.js';

const ERROR_OVERRIDES = {
  413: 'La imagen supera el tamaño máximo permitido (2 MB). Reduce su tamaño e inténtalo de nuevo.',
  415: 'El formato de la imagen no es compatible. Usa una imagen PNG, JPEG o WebP.',
  422: 'No se ha podido leer la imagen o extraer texto de ella. Comprueba que sea una captura válida, nítida y con texto legible.',
  503: 'El lector de texto de imágenes o el servicio de análisis no está disponible en este momento. Inténtalo de nuevo más tarde.',
};

function formatSize(bytes) {
  if (bytes >= 1_000_000) {
    return `${(bytes / 1_000_000).toFixed(1)} MB`;
  }
  const kilobytes = Math.max(1, Math.round(bytes / 1024));
  return `${kilobytes} KB`;
}

export default function ImageAnalyzer({ onBack, onAnalysisComplete }) {
  const [file, setFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (!result) {
      fileInputRef.current?.focus();
    }
  }, [result]);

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
        onAnalysisComplete?.({
          type: 'image',
          inputSummary: buildImageInputSummary(file),
          inputMeta: {
            fileName: file?.name || 'captura',
            fileSize: file?.size || 0,
          },
          result: outcome.result,
        });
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
      titleId="image-title"
      title="Analizar captura"
      description="Sube una imagen nítida para leer su texto mediante OCR."
      privacyNotice="La imagen se procesa en memoria y no se guarda; solo se conserva el resumen del análisis en el historial local de este navegador sin sincronización con otros dispositivos. Formatos admitidos: PNG, JPEG o WebP hasta 2 MB. El OCR puede cometer errores de lectura."
      onBack={onBack}
      showResult={Boolean(result)}
      onEditInput={() => setResult(null)}
      result={
        result && (
          <AnalysisResult
            result={result}
            onAnalyzeAnother={clearForm}
            onBack={onBack}
            analyzeAnotherLabel="Analizar otra captura"
          />
        )
      }
    >
      <form
        className="modal-form"
        onSubmit={handleSubmit}
        aria-busy={isLoading}
        noValidate
      >
        <div className="field-group">
          <div className="field-label-row">
            <label htmlFor="image-file" className="field-label">
              Imagen o captura de pantalla
            </label>
            <span className="optional-label">
              PNG, JPEG o WebP · Máx. {MAX_IMAGE_BYTES / 1_000_000} MB
            </span>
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
                Arrastra una captura aquí o{' '}
                <span className="upload-action-link">selecciónala</span>
              </p>
              <p className="upload-meta-copy">
                PNG, JPEG o WebP · Hasta {MAX_IMAGE_BYTES / 1_000_000} MB
              </p>
            </div>
          </div>

          <p id="image-help" className="field-help">
            Usa una captura nítida y evita subir datos personales innecesarios.
          </p>

          {file && (
            <div className="selected-file-card">
              {previewUrl && (
                <img
                  src={previewUrl}
                  alt="Vista previa de la captura seleccionada"
                  className="selected-file-preview"
                />
              )}
              <div className="selected-file-info">
                <p className="selected-file">
                  {file.name || 'captura'} ({formatSize(file.size)})
                </p>
                <p className="selected-file-note">
                  Lista para extracción de texto OCR y análisis.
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

        {isLoading && (
          <div className="loading-status" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <span>Extrayendo texto por OCR y analizando…</span>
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
          <button
            type="button"
            className="ghost-button"
            onClick={onBack}
            disabled={isLoading}
          >
            Cerrar
          </button>
        </div>
      </form>
    </ToolLayout>
  );
}
