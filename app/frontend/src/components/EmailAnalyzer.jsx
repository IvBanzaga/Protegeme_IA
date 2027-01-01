import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
import ToolLayout from './ToolLayout.jsx';
import {
  MAX_EMAIL_BODY_LENGTH,
  MAX_EMAIL_LINKS_LENGTH,
  MAX_EMAIL_SENDER_ADDRESS_LENGTH,
  MAX_EMAIL_SENDER_NAME_LENGTH,
  MAX_EMAIL_SUBJECT_LENGTH,
  analyzeEmail,
  validateEmailForm,
} from '../lib/analysis.js';
import { buildEmailInputSummary } from '../lib/history.js';

const ERROR_OVERRIDES = {
  413: 'El correo es demasiado grande. Reduce el contenido e inténtalo de nuevo.',
  422: 'El correo no es válido. Revisa el cuerpo y la dirección del remitente.',
};

export default function EmailAnalyzer({ onBack, onAnalysisComplete }) {
  const [senderName, setSenderName] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [links, setLinks] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const bodyRef = useRef(null);

  useEffect(() => {
    if (!result) {
      bodyRef.current?.focus();
    }
  }, [result]);

  const hasContent = Boolean(
    senderName || senderAddress || subject || body || links || error || result,
  );

  function clearForm() {
    setSenderName('');
    setSenderAddress('');
    setSubject('');
    setBody('');
    setLinks('');
    setError(null);
    setResult(null);
    bodyRef.current?.focus();
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (isLoading) {
      return;
    }

    const validationError = validateEmailForm({
      senderName,
      senderAddress,
      subject,
      body,
      links,
    });
    if (validationError) {
      setError(validationError);
      setResult(null);
      return;
    }

    const payload = { body };
    if (senderName.trim()) {
      payload.sender_name = senderName.trim();
    }
    if (senderAddress.trim()) {
      payload.sender_address = senderAddress.trim();
    }
    if (subject.trim()) {
      payload.subject = subject.trim();
    }
    if (links.trim()) {
      payload.links = links.trim();
    }

    setIsLoading(true);
    setError(null);
    setResult(null);

    try {
      const outcome = await analyzeEmail(payload, {
        errorOverrides: ERROR_OVERRIDES,
      });
      if (outcome.error) {
        setError(outcome.error);
      } else {
        setResult(outcome.result);
        onAnalysisComplete?.({
          type: 'email',
          inputSummary: buildEmailInputSummary(payload),
          inputMeta: {
            senderAddress: payload.sender_address || null,
            subject: payload.subject || null,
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
      icon="mail"
      titleId="email-title"
      title="Analizar correo"
      description="Revisa remitente, asunto, contenido y enlaces sin abrirlos."
      privacyNotice="El contenido no se guarda en ningún servidor; el historial se conserva exclusivamente en este navegador sin sincronización con otros dispositivos. No se verifica técnicamente el remitente (SPF, DKIM o DMARC) y ningún enlace se abre ni se visita."
      onBack={onBack}
      showResult={Boolean(result)}
      onEditInput={() => setResult(null)}
      result={
        result && (
          <AnalysisResult
            result={result}
            onAnalyzeAnother={clearForm}
            onBack={onBack}
            analyzeAnotherLabel="Analizar otro correo"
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
        <div className="field-row">
          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="email-sender-name" className="field-label">
                Nombre del remitente
              </label>
              <span className="optional-label">Opcional</span>
            </div>
            <input
              id="email-sender-name"
              className="text-input"
              type="text"
              value={senderName}
              onChange={(event) => setSenderName(event.target.value)}
              maxLength={MAX_EMAIL_SENDER_NAME_LENGTH}
              placeholder="Ej.: Banco Seguro"
              disabled={isLoading}
              autoComplete="off"
              spellCheck="false"
            />
          </div>

          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="email-sender-address" className="field-label">
                Dirección del remitente
              </label>
              <span className="optional-label">Opcional</span>
            </div>
            <input
              id="email-sender-address"
              className="text-input text-input--mono"
              type="email"
              value={senderAddress}
              onChange={(event) => setSenderAddress(event.target.value)}
              maxLength={MAX_EMAIL_SENDER_ADDRESS_LENGTH}
              placeholder="soporte@ejemplo.com"
              inputMode="email"
              disabled={isLoading}
              autoComplete="off"
              spellCheck="false"
            />
          </div>
        </div>

        <div className="field-group">
          <div className="field-label-row">
            <label htmlFor="email-subject" className="field-label">
              Asunto
            </label>
            <span className="optional-label">Opcional</span>
          </div>
          <input
            id="email-subject"
            className="text-input"
            type="text"
            value={subject}
            onChange={(event) => setSubject(event.target.value)}
            maxLength={MAX_EMAIL_SUBJECT_LENGTH}
            placeholder="Ej.: URGENTE: confirma tus datos"
            disabled={isLoading}
            autoComplete="off"
            spellCheck="true"
          />
        </div>

        <div className="field-group">
          <div className="field-label-row">
            <label htmlFor="email-body" className="field-label">
              Cuerpo del correo
            </label>
            <span
              id="email-body-counter"
              className={`char-counter${
                body.length > MAX_EMAIL_BODY_LENGTH * 0.9
                  ? ' char-counter--warning'
                  : ''
              }`}
            >
              {body.length} / {MAX_EMAIL_BODY_LENGTH}
            </span>
          </div>
          <textarea
            ref={bodyRef}
            id="email-body"
            className="message-textarea message-textarea--medium"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={MAX_EMAIL_BODY_LENGTH}
            rows={6}
            placeholder="Pega aquí el contenido del correo."
            aria-describedby="email-body-counter email-body-help"
            aria-required="true"
            disabled={isLoading}
            spellCheck="true"
            autoComplete="off"
          />
          <p id="email-body-help" className="field-help">
            Evita incluir contraseñas o códigos de verificación reales.
          </p>
        </div>

        <div className="field-group">
          <div className="field-label-row">
            <label htmlFor="email-links" className="field-label">
              Enlaces del correo
            </label>
            <span className="optional-label">Opcional</span>
          </div>
          <textarea
            id="email-links"
            className="message-textarea message-textarea--short text-input--mono"
            value={links}
            onChange={(event) => setLinks(event.target.value)}
            maxLength={MAX_EMAIL_LINKS_LENGTH}
            rows={2}
            placeholder="Pega aquí enlaces si quieres revisarlos por separado."
            disabled={isLoading}
            autoComplete="off"
            spellCheck="false"
            aria-describedby="email-links-help"
          />
          <p id="email-links-help" className="field-help">
            Ninguno se abre ni se visita.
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
            <span>Analizando el correo…</span>
          </div>
        )}

        <div className="form-actions">
          <button type="submit" className="primary-button" disabled={isLoading}>
            {isLoading ? 'Analizando…' : 'Analizar correo'}
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={clearForm}
            disabled={isLoading || !hasContent}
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
