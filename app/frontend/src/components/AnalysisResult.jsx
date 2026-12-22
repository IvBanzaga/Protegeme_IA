const RISK_META = {
  low: {
    label: 'Riesgo bajo',
    stepIndex: 0,
    description:
      'No se aprecian señales claras de fraude en el texto. Esto no garantiza que el contenido sea seguro.',
  },
  caution: {
    label: 'Precaución',
    stepIndex: 1,
    description:
      'Hay algún indicio sospechoso que conviene revisar. El contenido es ambiguo o no aporta suficiente información.',
  },
  high: {
    label: 'Riesgo alto',
    stepIndex: 2,
    description:
      'Se han detectado varios indicios compatibles con fraude. Actúa con prudencia y verifica por un canal oficial.',
  },
  critical: {
    label: 'Riesgo crítico',
    stepIndex: 3,
    description:
      'Hay indicios claros y graves de intento de engaño. No compartas datos ni realices pagos y busca ayuda oficial si ya lo has hecho.',
  },
};

const RISK_SCALE = [
  { id: 'low', label: 'Bajo' },
  { id: 'caution', label: 'Precaución' },
  { id: 'high', label: 'Alto' },
  { id: 'critical', label: 'Crítico' },
];

const CONFIDENCE_LABELS = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
};

const CONTENT_TYPE_LABELS = {
  message: 'Mensaje',
  email: 'Correo electrónico',
  url: 'Enlace',
  image: 'Captura de pantalla',
};

const HEADING_PREFIX = /^#{1,6}\s+/;
const LIST_PREFIX = /^(?:[-*•·–—]+|\d{1,2}[.)])\s+/;
const MARKER_ONLY = /^(?:[-*•·–—]+|\d{1,2}[.)])$/;
const TRAILING_NUMBERING = /\s+\d{1,2}[.)]\s*$/;
const BOLD_PATTERN = /\*\*([^*]+)\*\*/g;
const INLINE_CODE_PATTERN = /`([^`\n]+)`/g;

function asList(value) {
  return Array.isArray(value) ? value : [];
}

function asObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : null;
}

/**
 * Convierte un texto del modelo en texto plano seguro para mostrar en JSX.
 * Elimina viñetas y numeraciones de Markdown, líneas que solo contienen
 * marcadores sueltos ("-", "1.") y marcas de énfasis/código. Mantiene el
 * contenido, los acentos, los saltos convertidos en espacios y los caracteres
 * especiales, que React escapa al renderizarlos como texto.
 */
function cleanDisplayText(value, fallback = '') {
  if (typeof value !== 'string') {
    return fallback;
  }

  const lines = [];
  const normalized = value.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ');

  for (const rawLine of normalized.split('\n')) {
    let line = rawLine.trim();
    if (!line || line.startsWith('```')) {
      continue;
    }

    line = line.replace(HEADING_PREFIX, '');

    let previous = null;
    while (previous !== line) {
      previous = line;
      line = line.replace(LIST_PREFIX, '').trim();
    }

    line = line.replace(TRAILING_NUMBERING, '').trim();
    if (!line || MARKER_ONLY.test(line)) {
      continue;
    }

    line = line
      .replace(BOLD_PATTERN, '$1')
      .replace(INLINE_CODE_PATTERN, '$1')
      .replace(/\s+/g, ' ')
      .trim();

    if (line && !MARKER_ONLY.test(line)) {
      lines.push(line);
    }
  }

  const cleaned = lines.join(' ').trim();
  return cleaned || fallback;
}

function cleanTextList(value) {
  return asList(value)
    .map((item) => cleanDisplayText(item))
    .filter(Boolean);
}

function RiskIcon({ level }) {
  switch (level) {
    case 'low':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 3.5 5 6.5v5.5c0 4.6 3 8.6 7 9.8 4-1.2 7-5.2 7-9.8V6.5l-7-3Z" />
          <path d="m9 12.2 2.1 2.1 4.2-4.3" />
        </svg>
      );
    case 'caution':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v4.5M12 16h.01" />
        </svg>
      );
    case 'high':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 4 3.5 19h17L12 4Z" />
          <path d="M12 9.5v4.5M12 16.5h.01" />
        </svg>
      );
    case 'critical':
    default:
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M8.3 3.5h7.4L20.5 8.3v7.4l-4.8 4.8H8.3l-4.8-4.8V8.3l4.8-4.8Z" />
          <path d="M12 8v5M12 16h.01" />
        </svg>
      );
  }
}

const EMPTY_SIGNAL_EVIDENCE = 'No se ha detallado la evidencia.';
const EMPTY_SIGNAL_EXPLANATION = 'No se ha detallado la explicación.';

export default function AnalysisResult({
  result,
  onAnalyzeAnother,
  onBack,
  analyzeAnotherLabel = 'Analizar otro mensaje',
}) {
  const riskKey = RISK_META[result.risk_level] ? result.risk_level : 'caution';
  const risk = RISK_META[riskKey];
  const confidence = CONFIDENCE_LABELS[result.confidence] || 'No indicada';
  const contentTypeLabel = CONTENT_TYPE_LABELS[result.content_type] || null;
  const summary = cleanDisplayText(
    result.summary,
    'No se ha recibido un resumen del análisis.',
  );
  const signals = asList(result.signals)
    .map((signal, index) => {
      const item = asObject(signal);
      if (!item) {
        return null;
      }
      return {
        name: cleanDisplayText(item.name, `Señal ${index + 1}`),
        evidence: cleanDisplayText(item.evidence, EMPTY_SIGNAL_EVIDENCE),
        explanation: cleanDisplayText(
          item.explanation,
          EMPTY_SIGNAL_EXPLANATION,
        ),
      };
    })
    .filter(Boolean);
  const preventiveActions = cleanTextList(result.preventive_actions);
  const ifAlreadyInteracted = cleanTextList(result.if_already_interacted);
  const limitations = cleanTextList(result.limitations);

  return (
    <section
      className={`result-panel result-panel--${result.risk_level}`}
      aria-labelledby="result-title"
    >
      <div className={`result-banner result-banner--${riskKey}`}>
        <div className="result-heading">
          <div className="result-title-lockup">
            <span className={`result-risk-icon result-risk-icon--${riskKey}`}>
              <RiskIcon level={riskKey} />
            </span>
            <div>
              <p className="result-kicker">Resultado del análisis</p>
              <h2 id="result-title">{risk.label}</h2>
            </div>
          </div>
          <span className={`risk-badge risk-badge--${result.risk_level}`}>
            {risk.label}
          </span>
        </div>

        <p className="risk-description">{risk.description}</p>

        <div
          className="risk-meter"
          aria-label={`Nivel orientativo: ${risk.label} en una escala de cuatro niveles`}
        >
          {RISK_SCALE.map((step, index) => {
            const isFilled = index <= risk.stepIndex;
            const isCurrent = index === risk.stepIndex;
            return (
              <div
                key={step.id}
                className={`risk-meter-step${
                  isFilled ? ` risk-meter-step--filled risk-meter-step--${riskKey}` : ''
                }${isCurrent ? ' risk-meter-step--current' : ''}`}
              >
                <span className="risk-meter-bar" aria-hidden="true" />
                <span className="risk-meter-label">{step.label}</span>
              </div>
            );
          })}
        </div>

        <div className="result-meta-strip">
          {contentTypeLabel && (
            <>
              <span>
                Contenido analizado: <strong>{contentTypeLabel}</strong>
              </span>
              <span aria-hidden="true">/</span>
            </>
          )}
          <span className="confidence-line">
            Confianza del análisis: <strong>{confidence}</strong>
          </span>
          <span aria-hidden="true">/</span>
          <span>
            Indicadores detectados: <strong className="tabular-value">{signals.length}</strong>
          </span>
        </div>
      </div>

      <div className="result-body">
        <div className="result-summary">
          <h3>Resumen</h3>
          <p>{summary}</p>
        </div>

        <div className="result-block">
          <div className="result-block-header">
            <h3>Señales detectadas</h3>
            <span className="result-block-note">
              Indicios orientativos observados en el contenido
            </span>
          </div>
          {signals.length > 0 ? (
            <ul className="signal-list">
              {signals.map((signal, index) => (
                <li className="signal-card" key={`signal-${index}`}>
                  <h4 className="signal-name">{signal.name}</h4>
                  <dl className="signal-details">
                    <div className="signal-detail">
                      <dt>Evidencia</dt>
                      <dd>{signal.evidence}</dd>
                    </div>
                    <div className="signal-detail">
                      <dt>Explicación</dt>
                      <dd>{signal.explanation}</dd>
                    </div>
                  </dl>
                </li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">
              No se han identificado señales concretas en el texto.
            </p>
          )}
        </div>

        <div className="result-recommendations-grid">
          <div className="result-block result-block--guidance">
            <h3>Acciones preventivas</h3>
            {preventiveActions.length > 0 ? (
              <ul className="action-list action-list--preventive">
                {preventiveActions.map((action, index) => (
                  <li key={`preventive-${index}`}>{action}</li>
                ))}
              </ul>
            ) : (
              <p className="muted-text">
                No se han indicado acciones preventivas específicas.
              </p>
            )}
          </div>

          <div className="result-block result-block--recovery">
            <h3>Si ya has interactuado</h3>
            {ifAlreadyInteracted.length > 0 ? (
              <ul className="action-list action-list--recovery">
                {ifAlreadyInteracted.map((action, index) => (
                  <li key={`interacted-${index}`}>{action}</li>
                ))}
              </ul>
            ) : (
              <p className="muted-text">
                No se han indicado actuaciones específicas para este caso. Si has
                compartido datos, códigos o dinero, contacta con la entidad
                correspondiente por su canal oficial.
              </p>
            )}
          </div>
        </div>

        <div className="result-block result-block--limitations">
          <h3>Limitaciones</h3>
          {limitations.length > 0 ? (
            <ul className="limitations-list">
              {limitations.map((limitation, index) => (
                <li key={`limitation-${index}`}>{limitation}</li>
              ))}
            </ul>
          ) : (
            <p className="muted-text">
              El análisis es orientativo y se basa únicamente en el texto proporcionado.
            </p>
          )}
          <p className="orientation-disclaimer" role="note">
            Aviso importante: este análisis es orientativo y no garantiza la detección de
            todas las amenazas ni confirma de forma definitiva un fraude. Ante cualquier
            duda, contrasta la información por el canal oficial de la entidad.
          </p>
        </div>

        <div className="result-actions">
          <button type="button" className="primary-button" onClick={onAnalyzeAnother}>
            {analyzeAnotherLabel}
          </button>
          <button type="button" className="secondary-button" onClick={onBack}>
            Volver a las opciones
          </button>
        </div>
      </div>
    </section>
  );
}
