import { useEffect, useRef, useState } from 'react';
import AnalysisResult from './AnalysisResult.jsx';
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

  useEffect(() => {
    bodyRef.current?.focus();
  }, []);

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
    <section className="tool-section" aria-labelledby="email-title">
      <button type="button" className="text-button back-button" onClick={onBack}>
        ← Volver a las opciones
      </button>

      <div className="tool-header">
        <p className="badge">Análisis de correos</p>
        <h2 id="email-title">Analiza un correo sospechoso</h2>
        <p>
          Pega el remitente, el asunto, el cuerpo y los enlaces del correo. Revisaremos
          posibles señales de phishing, suplantación o fraude y te daremos
          recomendaciones sencillas.
        </p>
      </div>

      <p className="privacy-notice" role="note">
        El contenido que pegues se envía al proveedor de IA para su análisis y no se
        guarda en esta aplicación. No se comprueba técnicamente la autenticación del
        remitente (SPF, DKIM o DMARC) ni se visitan los enlaces. El resultado es
        orientativo. Evita incluir contraseñas, códigos reales o datos que no sean
        necesarios.
      </p>

      <form
        className="analyzer-form"
        onSubmit={handleSubmit}
        aria-busy={isLoading}
        noValidate
      >
        <div className="field-group">
          <label htmlFor="email-sender-name" className="field-label">
            Nombre visible del remitente
            <span className="optional-label">Opcional</span>
          </label>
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
          <label htmlFor="email-sender-address" className="field-label">
            Dirección del remitente
            <span className="optional-label">Opcional</span>
          </label>
          <input
            id="email-sender-address"
            className="text-input"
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
            Escríbela tal como aparece en tu correo. No se verifica que sea real ni que
            el remitente sea auténtico.
          </p>
        </div>

        <div className="field-group">
          <label htmlFor="email-subject" className="field-label">
            Asunto
            <span className="optional-label">Opcional</span>
          </label>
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
          <label htmlFor="email-body" className="field-label">
            Cuerpo del correo
          </label>
          <textarea
            ref={bodyRef}
            id="email-body"
            className="message-textarea"
            value={body}
            onChange={(event) => setBody(event.target.value)}
            maxLength={MAX_EMAIL_BODY_LENGTH}
            rows={9}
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
          <label htmlFor="email-links" className="field-label">
            Enlaces del correo
            <span className="optional-label">Opcional</span>
          </label>
          <textarea
            id="email-links"
            className="message-textarea message-textarea--short"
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

        {error && (
          <p className="error-message" role="alert">
            {error}
          </p>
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
          <p className="loading-status" role="status" aria-live="polite">
            <span className="spinner" aria-hidden="true" />
            Analizando el correo. Esto puede tardar unos segundos…
          </p>
        )}
      </form>

      {result && (
        <AnalysisResult
          result={result}
          onAnalyzeAnother={clearForm}
          onBack={onBack}
          analyzeAnotherLabel="Analizar otro correo"
        />
      )}
    </section>
  );
}
