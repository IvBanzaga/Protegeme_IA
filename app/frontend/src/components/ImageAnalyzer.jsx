import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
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

function formatSize(bytes) {
  if (bytes >= 1_000_000) {
    return `${(bytes / 1_000_000).toFixed(1)} MB`;
  }
  const kilobytes = Math.max(1, Math.round(bytes / 1024));
  return `${kilobytes} KB`;
}

export default function ImageAnalyzer({ onBack }) {
  const [file, setFile] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    fileInputRef.current?.focus();
  }, []);

  function clearForm() {
    setFile(null);
    setError(null);
    setResult(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.focus();
    }
  }

  function handleFileChange(event) {
    const nextFile = event.target.files?.[0] ?? null;
    if (!nextFile) {
      return;
    }
    setFile(nextFile);
    setError(null);
    setResult(null);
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
    <section className="tool-section" aria-labelledby="image-title">
      <button type="button" className="text-button back-button" onClick={onBack}>
        ← Volver a las opciones
      </button>

      <div className="tool-header">
        <p className="badge">Análisis de capturas</p>
        <h2 id="image-title">Analiza una captura de pantalla</h2>
        <p>
          Sube una captura de un mensaje, correo, SMS o conversación. Intentaremos leer
          su texto con OCR y revisar posibles señales de fraude.
        </p>
      </div>

      <p className="privacy-notice" role="note">
        La imagen se procesa en memoria, no se guarda en esta aplicación y el texto
        extraído se envía al proveedor de IA para su análisis. El OCR puede leer mal
        letras, números o enlaces, por lo que el resultado es orientativo: no confirma
        por sí solo que el contenido sea fraudulento ni seguro. Formatos admitidos:
        PNG, JPEG o WebP, hasta 2 MB.
      </p>

      <form
        className="analyzer-form"
        onSubmit={handleSubmit}
        aria-busy={isLoading}
        noValidate
      >
        <div className="field-group">
          <label htmlFor="image-file" className="field-label">
            Captura de pantalla
          </label>
          <input
            ref={fileInputRef}
            id="image-file"
            className="file-input"
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleFileChange}
            aria-describedby="image-help"
            aria-required="true"
            disabled={isLoading}
          />
          <p id="image-help" className="field-help">
            Usa una captura nítida y con letras legibles. Tamaño máximo:{' '}
            {MAX_IMAGE_BYTES / 1_000_000} MB. El texto
            de una captura puede contener datos personales; evita subir información que
            no sea necesaria.
          </p>
          {file && (
            <p className="selected-file">
              Archivo seleccionado: {file.name || 'captura'} ({formatSize(file.size)})
            </p>
          )}
        </div>

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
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
          <p className="loading-status" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            Extrayendo el texto de la imagen y analizándolo. Esto puede tardar unos
            segundos…
          </p>
        )}
      </form>

      {result && (
        <AnalysisResult
          result={result}
          onAnalyzeAnother={clearForm}
          onBack={onBack}
          analyzeAnotherLabel="Analizar otra captura"
        />
      )}
    </section>
  );
}
