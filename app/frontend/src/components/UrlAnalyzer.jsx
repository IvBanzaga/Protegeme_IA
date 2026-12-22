import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
import ToolLayout from './ToolLayout.jsx';
import {
  MAX_URL_LENGTH,
  analyzeUrl,
  validateUrlInput,
} from '../lib/analysis.js';

const ERROR_OVERRIDES = {
  413: 'La petición es demasiado grande. Acorta la URL e inténtalo de nuevo.',
  422: 'La URL no es válida. Debe empezar por http:// o https:// y no contener espacios.',
};

const SCOPE_ITEMS = [
  'Dominio principal, subdominios y dominios parecidos a marcas conocidas.',
  'Uso de direcciones IP, puertos poco habituales o acortadores.',
  'Caracteres engañosos o estructuras pensadas para confundir.',
  'Análisis exclusivamente textual: el enlace nunca se abre.',
];

export default function UrlAnalyzer({ onBack }) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const inputRef = useRef(null);
  const resultAnchorRef = useRef(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (result && resultAnchorRef.current?.scrollIntoView) {
      resultAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [result]);

  function clearForm() {
    setUrl('');
    setError(null);
    setResult(null);
    inputRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) {
      return;
    }

    const validationError = validateUrlInput(url);
    if (validationError) {
      setError(validationError);
      setResult(null);
      return;
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const outcome = await analyzeUrl(url.trim(), {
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
      icon="link"
      category="Comprobación de enlaces"
      titleId="url-title"
      title="Comprueba un enlace sospechoso"
      description="Pega una dirección web para revisar su estructura y posibles señales de engaño o suplantación. La dirección se analiza como texto: nunca se abre ni se visita."
      privacyNotice="La URL se envía como texto al proveedor de IA y no se guarda en esta aplicación. No se abre el enlace, no se carga la página y no se consulta su reputación en ningún servicio externo. El resultado es orientativo: una URL desconocida no es automáticamente fraudulenta y la ausencia de indicadores no demuestra que sea segura."
      scopeTitle="Indicadores que revisamos"
      scopeItems={SCOPE_ITEMS}
      onBack={onBack}
      result={
        result && (
          <div ref={resultAnchorRef} className="result-anchor">
            <AnalysisResult
              result={result}
              onAnalyzeAnother={clearForm}
              onBack={onBack}
              analyzeAnotherLabel="Comprobar otro enlace"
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
            <label htmlFor="url-input" className="field-label">
              Dirección web que quieres comprobar
            </label>
            <span className="required-label">Obligatorio</span>
          </div>
          <div className="url-input-wrap">
            <span className="url-input-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
                <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
              </svg>
            </span>
            <input
              ref={inputRef}
              id="url-input"
              className="text-input text-input--mono url-text-input"
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              maxLength={MAX_URL_LENGTH}
              placeholder="https://ejemplo.com/aviso"
              inputMode="url"
              aria-describedby="url-help url-counter"
              aria-required="true"
              disabled={isLoading}
              autoComplete="off"
              autoCapitalize="none"
              spellCheck="false"
            />
          </div>

          <div className="field-meta">
            <span id="url-help">
              Debe empezar por http:// o https://. No pegues contraseñas ni datos
              privados dentro de la dirección.
            </span>
            <span
              id="url-counter"
              className={`char-counter${
                url.length > MAX_URL_LENGTH * 0.9 ? ' char-counter--warning' : ''
              }`}
            >
              {url.length} / {MAX_URL_LENGTH} caracteres
            </span>
          </div>
          <p className="field-help">
            Se revisan, entre otros, el dominio y subdominios, direcciones IP,
            caracteres engañosos, dominios parecidos a marcas conocidas, acortadores,
            puertos y estructuras sospechosas.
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

        <div className="form-actions">
          <button type="submit" className="primary-button" disabled={isLoading}>
            {isLoading ? 'Comprobando…' : 'Comprobar enlace'}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={clearForm}
            disabled={isLoading || (!url && !result && !error)}
          >
            Limpiar
          </button>
        </div>

        {isLoading && (
          <div className="loading-status" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <span>Comprobando el enlace. Esto puede tardar unos segundos…</span>
          </div>
        )}
      </form>
    </ToolLayout>
  );
}
