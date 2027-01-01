import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
import ToolLayout from './ToolLayout.jsx';
import { buildMessageInputSummary } from '../lib/history.js';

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

export default function MessageAnalyzer({ onBack, onAnalysisComplete }) {
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const textareaRef = useRef(null);

  useEffect(() => {
    if (!result) {
      textareaRef.current?.focus();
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
      onAnalysisComplete?.({
        type: 'message',
        inputSummary: buildMessageInputSummary(text),
        result: payload,
      });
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
      titleId="message-title"
      title="Analizar mensaje"
      description="Pega un SMS, WhatsApp o texto sospechoso."
      privacyNotice="El contenido no se guarda en ningún servidor; el historial se conserva exclusivamente en este navegador sin sincronización con otros dispositivos. Resultado orientativo: evita pegar contraseñas o códigos reales."
      onBack={onBack}
      showResult={Boolean(result)}
      onEditInput={() => setResult(null)}
      result={
        result && (
          <AnalysisResult
            result={result}
            onAnalyzeAnother={clearForm}
            onBack={onBack}
          />
        )
      }
    >
      <form className="modal-form" onSubmit={handleSubmit} aria-busy={isLoading}>
        <div className="field-group">
          <div className="field-label-row">
            <label htmlFor="message-text" className="field-label">
              Texto del mensaje
            </label>
            <span
              id="message-counter"
              className={`char-counter${
                text.length > MAX_MESSAGE_LENGTH * 0.9 ? ' char-counter--warning' : ''
              }`}
            >
              {text.length} / {MAX_MESSAGE_LENGTH}
            </span>
          </div>
          <textarea
            ref={textareaRef}
            id="message-text"
            className="message-textarea"
            value={text}
            onChange={(event) => setText(event.target.value)}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={8}
            placeholder="Pega aquí el mensaje completo, incluido cualquier enlace o remitente."
            aria-describedby="message-counter message-help"
            disabled={isLoading}
            spellCheck="true"
            autoComplete="off"
          />
          <p id="message-help" className="field-help">
            No incluyas contraseñas ni códigos de verificación reales.
          </p>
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
            <span>Analizando el mensaje…</span>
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
