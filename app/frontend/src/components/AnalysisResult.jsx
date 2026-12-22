const RISK_META = {
  low: {
    label: 'Riesgo bajo',
    description:
      'No se aprecian señales claras de fraude en el texto. Esto no garantiza que el mensaje sea seguro.',
  },
  caution: {
    label: 'Precaución',
    description:
      'Hay algún indicio que conviene revisar. El mensaje es ambiguo o no aporta suficiente información.',
  },
  high: {
    label: 'Riesgo alto',
    description:
      'Se han detectado varios indicios compatibles con fraude. Actúa con prudencia.',
  },
  critical: {
    label: 'Riesgo crítico',
    description:
      'Hay indicios claros y graves. No compartas datos ni realices pagos y busca ayuda si ya lo has hecho.',
  },
};

const CONFIDENCE_LABELS = {
  low: 'Baja',
  medium: 'Media',
  high: 'Alta',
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

const EMPTY_SIGNAL_EVIDENCE = 'No se ha detallado la evidencia.';
const EMPTY_SIGNAL_EXPLANATION = 'No se ha detallado la explicación.';

export default function AnalysisResult({
  result,
  onAnalyzeAnother,
  onBack,
  analyzeAnotherLabel = 'Analizar otro mensaje',
}) {
  const risk = RISK_META[result.risk_level] || RISK_META.caution;
  const confidence = CONFIDENCE_LABELS[result.confidence] || 'No indicada';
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
      <div className="result-heading">
        <div>
          <p className="result-kicker">Resultado del análisis</p>
          <h2 id="result-title">{risk.label}</h2>
        </div>
        <span className={`risk-badge risk-badge--${result.risk_level}`}>
          {risk.label}
        </span>
      </div>

      <p className="risk-description">{risk.description}</p>

      <div className="result-summary">
        <h3>Resumen</h3>
        <p>{summary}</p>
        <p className="confidence-line">
          Confianza del análisis: <strong>{confidence}</strong>
        </p>
      </div>

      <div className="result-block">
        <h3>Señales detectadas</h3>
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

      <div className="result-block">
        <h3>Acciones preventivas</h3>
        {preventiveActions.length > 0 ? (
          <ul className="action-list">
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

      <div className="result-block">
        <h3>Si ya has interactuado</h3>
        {ifAlreadyInteracted.length > 0 ? (
          <ul className="action-list">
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

      <div className="result-block">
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
      </div>

      <div className="result-actions">
        <button type="button" className="primary-button" onClick={onAnalyzeAnother}>
          {analyzeAnotherLabel}
        </button>
        <button type="button" className="secondary-button" onClick={onBack}>
          Volver a las opciones
        </button>
      </div>
    </section>
  );
}
