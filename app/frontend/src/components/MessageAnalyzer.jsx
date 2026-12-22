import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
import ToolLayout from './ToolLayout.jsx';

const MAX_MESSAGE_LENGTH = 5000;
const RISK_LEVELS = new Set(['low', 'caution', 'high', 'critical']);

const ERROR_MESSAGES = {
  413: 'La petición es demasiado grande. Reduce el tamaño del mensaje e inténtalo de nuevo.',
  422: 'El mensaje no es válido. Comprueba que no esté vacío y que no supere los 5.000 caracteres.',
  429: 'Se han realizado demasiadas solicitudes en poco tiempo. Espera un momento e inténtalo de nuevo.',
  502: 'El servicio de análisis no devolvió una respuesta válida. Inténtalo de nuevo más tarde.',
  503: 'El servicio de análisis no está disponible en este momento. Inténtalo de nuevo más tarde.',
  504: 'El análisis está tardando demasiado. Inténtalo de nuevo en unos minutos.',
};

const SCOPE_ITEMS = [
  'Urgencia artificial o amenazas de bloqueo inmediato.',
  'Suplantación de bancos, paquetería o administraciones.',
  'Petición de contraseñas, códigos SMS o pagos rápidos.',
  'Enlaces sospechosos incluidos dentro del mensaje.',
];

function getErrorMessage(status) {
  return (
    ERROR_MESSAGES[status] ||
    'No se ha podido completar el análisis. Inténtalo de nuevo más tarde.'
  );
}

function isAnalysisResult(value) {
  return (
    value &&
    typeof value === 'object' &&
    typeof value.summary === 'string' &&
    RISK_LEVELS.has(value.risk_level)
  );
}

export default function MessageAnalyzer({ onBack }) {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const textareaRef = useRef(null);
  const resultAnchorRef = useRef(null);

  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  useEffect(() => {
    if (result && resultAnchorRef.current?.scrollIntoView) {
      resultAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [result]);

  const canSubmit =
    !isLoading && text.trim().length > 0 && text.length <= MAX_MESSAGE_LENGTH;

  function clearForm() {
    setText('');
    setError(null);
    setResult(null);
    textareaRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!canSubmit) {
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const response = await fetch('/api/analyze/message', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      let payload = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        setError(getErrorMessage(response.status));
        return;
      }
      if (!isAnalysisResult(payload)) {
        setError(
          'El servicio de análisis no devolvió un resultado válido. Inténtalo de nuevo más tarde.',
        );
        return;
      }

      setResult(payload);
    } catch {
      setError(
        'No se ha podido conectar con el servicio de análisis. Comprueba tu conexión e inténtalo de nuevo.',
      );
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <ToolLayout
      icon="message"
      category="Análisis de mensajes"
      titleId="message-title"
      title="Analiza un mensaje sospechoso"
      description="Pega el texto de un SMS, WhatsApp u otra aplicación. Revisaremos posibles señales de fraude y te daremos recomendaciones sencillas."
      privacyNotice="El contenido que escribas se envía al proveedor de IA para su análisis y no se guarda en esta aplicación. El resultado es orientativo: no confirma por sí solo que un mensaje sea fraudulento ni que sea seguro. Evita incluir datos que no sean necesarios."
      scopeTitle="Qué señales revisamos"
      scopeItems={SCOPE_ITEMS}
      onBack={onBack}
      result={
        result && (
          <div ref={resultAnchorRef} className="result-anchor">
            <AnalysisResult
              result={result}
              onAnalyzeAnother={clearForm}
              onBack={onBack}
            />
          </div>
        )
      }
    >
      <form className="analyzer-form" onSubmit={handleSubmit} aria-busy={isLoading}>
        <div className="field-group">
          <div className="field-label-row">
            <label htmlFor="message-text" className="field-label">
              Mensaje que quieres analizar
            </label>
            <span className="required-label">Obligatorio</span>
          </div>
          <textarea
            ref={textareaRef}
            id="message-text"
            className="message-textarea"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={9}
            placeholder="Pega aquí el mensaje completo, incluido el enlace o el remitente si aparece."
            aria-describedby="message-counter message-help"
            disabled={isLoading}
            spellCheck="true"
            autoComplete="off"
          />
          <div className="field-meta">
            <span id="message-help">
              No incluyas contraseñas ni códigos de verificación reales.
            </span>
            <span
              id="message-counter"
              className={`char-counter${
                text.length > MAX_MESSAGE_LENGTH * 0.9 ? ' char-counter--warning' : ''
              }`}
            >
              {text.length} / {MAX_MESSAGE_LENGTH} caracteres
            </span>
          </div>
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
          <button type="submit" className="primary-button" disabled={!canSubmit}>
            {isLoading ? 'Analizando…' : 'Analizar mensaje'}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={clearForm}
            disabled={isLoading || (!text && !result && !error)}
          >
            Limpiar
          </button>
        </div>

        {isLoading && (
          <div className="loading-status" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <span>Analizando el mensaje. Esto puede tardar unos segundos…</span>
          </div>
        )}
      </form>
    </ToolLayout>
  );
}
