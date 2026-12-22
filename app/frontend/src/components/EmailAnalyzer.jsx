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

const ERROR_OVERRIDES = {
  413: 'El correo es demasiado grande. Reduce el contenido e inténtalo de nuevo.',
  422: 'El correo no es válido. Revisa el cuerpo y la dirección del remitente.',
};

const SCOPE_ITEMS = [
  'Coherencia entre el nombre visible y la dirección del remitente.',
  'Asuntos con presión, premios inesperados o avisos urgentes.',
  'Contenido del mensaje y peticiones de datos o pagos.',
  'Enlaces pegados o presentes en el texto, siempre sin abrirlos.',
];

export default function EmailAnalyzer({ onBack }) {
  const [senderName, setSenderName] = useState('');
  const [senderAddress, setSenderAddress] = useState('');
  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [links, setLinks] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const bodyRef = useRef(null);
  const resultAnchorRef = useRef(null);

  useEffect(() => {
    bodyRef.current?.focus();
  }, []);

  useEffect(() => {
    if (result && resultAnchorRef.current?.scrollIntoView) {
      resultAnchorRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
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
      category="Análisis de correos"
      titleId="email-title"
      title="Analiza un correo sospechoso"
      description="Pega el remitente, el asunto, el cuerpo y los enlaces del correo. Revisaremos posibles señales de phishing, suplantación o fraude y te daremos recomendaciones sencillas."
      privacyNotice="El contenido que pegues se envía al proveedor de IA para su análisis y no se guarda en esta aplicación. No se comprueba técnicamente la autenticación del remitente (SPF, DKIM o DMARC) ni se visitan los enlaces. El resultado es orientativo. Evita incluir contraseñas, códigos reales o datos que no sean necesarios."
      scopeTitle="Qué partes puedes revisar"
      scopeItems={SCOPE_ITEMS}
      onBack={onBack}
      result={
        result && (
          <div ref={resultAnchorRef} className="result-anchor">
            <AnalysisResult
              result={result}
              onAnalyzeAnother={clearForm}
              onBack={onBack}
              analyzeAnotherLabel="Analizar otro correo"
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
        <div className="form-subsection">
          <p className="form-subsection-title">Datos del encabezado (opcionales)</p>

          <div className="field-row">
            <div className="field-group">
              <div className="field-label-row">
                <label htmlFor="email-sender-name" className="field-label">
                  Nombre visible del remitente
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
                aria-describedby="email-address-help"
              />
              <p id="email-address-help" className="field-help">
                Escríbela tal como aparece en tu correo. No se verifica que sea real ni
                que el remitente sea auténtico.
              </p>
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
        </div>

        <div className="form-subsection form-subsection--divided">
          <p className="form-subsection-title">Contenido y enlaces</p>

          <div className="field-group">
            <div className="field-label-row">
              <label htmlFor="email-body" className="field-label">
                Cuerpo del correo
              </label>
              <span className="required-label">Obligatorio</span>
            </div>
            <textarea
              ref={bodyRef}
              id="email-body"
              className="message-textarea"
              value={body}
              onChange={(event) => setBody(event.target.value)}
              maxLength={MAX_EMAIL_BODY_LENGTH}
              rows={8}
              placeholder="Pega aquí el texto completo del correo, incluidos los enlaces que aparezcan."
              aria-describedby="email-body-counter email-body-help"
              aria-required="true"
              disabled={isLoading}
              spellCheck="true"
              autoComplete="off"
            />
            <div className="field-meta">
              <span id="email-body-help">
                No incluyas contraseñas ni códigos de verificación reales.
              </span>
              <span
                id="email-body-counter"
                className={`char-counter${
                  body.length > MAX_EMAIL_BODY_LENGTH * 0.9
                    ? ' char-counter--warning'
                    : ''
                }`}
              >
                {body.length} / {MAX_EMAIL_BODY_LENGTH} caracteres
              </span>
            </div>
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
              rows={3}
              placeholder="Pega aquí los enlaces si quieres revisarlos por separado. No se abrirán ni visitarán."
              disabled={isLoading}
              autoComplete="off"
              spellCheck="false"
              aria-describedby="email-links-help"
            />
            <p id="email-links-help" className="field-help">
              También se detectan los enlaces que aparezcan en el asunto o el cuerpo.
              Ninguno se abre ni se visita.
            </p>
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
        </div>

        {isLoading && (
          <div className="loading-status" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            <span>Analizando el correo. Esto puede tardar unos segundos…</span>
          </div>
        )}
      </form>
    </ToolLayout>
  );
}
