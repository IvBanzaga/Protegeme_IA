import { useEffect, useRef } from 'react';
import { ShieldMark } from './BrandLogo.jsx';

const RISK_GUIDE = [
  {
    level: 'low',
    label: 'Riesgo bajo',
    detail:
      'No se aprecian señales claras de engaño en el contenido aportado, pero conviene mantener precaución si no esperabas el aviso.',
  },
  {
    level: 'caution',
    label: 'Precaución',
    detail:
      'Existen indicios ambiguos o falta contexto. Verifica siempre la información por un canal oficial antes de responder.',
  },
  {
    level: 'high',
    label: 'Riesgo alto',
    detail:
      'Se detectan varias señales frecuentes de phishing o fraude. Evita pulsar enlaces, responder o compartir datos.',
  },
  {
    level: 'critical',
    label: 'Riesgo crítico',
    detail:
      'Hay indicios graves y claros de intento de estafa. No facilites datos ni pagos y contacta con la entidad oficial si ya interactuaste.',
  },
];

export default function HelpModal({ isOpen, onClose }) {
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        onClose();
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div
        className="modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="help-modal-title"
      >
        <div className="modal-header">
          <div className="modal-title-group">
            <ShieldMark className="modal-shield" />
            <div>
              <h2 id="help-modal-title">Cómo usar ProtegeMe AI</h2>
              <p className="modal-subtitle">
                Guía práctica para interpretar los resultados con tranquilidad
              </p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            type="button"
            className="modal-close"
            onClick={onClose}
            aria-label="Cerrar guía de uso"
          >
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        <div className="modal-body">
          <section className="help-section">
            <h3>Indicio sospechoso frente a amenaza confirmada</h3>
            <p>
              Un <strong>indicio sospechoso</strong> es una pista habitual en fraudes
              digitales (por ejemplo, urgencia exagerada o un dominio parecido a un
              banco). Que aparezca un indicio ayuda a extremar la prudencia, pero el
              análisis es <strong>orientativo</strong>: no confirma por sí solo una
              estafa ni garantiza que un contenido sea seguro.
            </p>
          </section>

          <section className="help-section">
            <h3>Niveles de riesgo</h3>
            <ul className="risk-guide-list">
              {RISK_GUIDE.map((item) => (
                <li key={item.level} className="risk-guide-item">
                  <span className={`risk-guide-label risk-guide-label--${item.level}`}>
                    {item.label}
                  </span>
                  <p>{item.detail}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="help-section">
            <h3>Privacidad y buenas prácticas</h3>
            <ul className="help-bullets">
              <li>
                No pegues contraseñas, códigos SMS reales, números de tarjeta ni
                documentos confidenciales.
              </li>
              <li>
                El contenido no se almacena en ningún servidor: el historial de
                comprobaciones se guarda exclusivamente en este navegador
                (<code>localStorage</code>) y no se sincroniza con otros dispositivos.
              </li>
              <li>
                Los enlaces se revisan únicamente como texto: nunca se abren ni se
                visitan.
              </li>
              <li>
                Si tienes dudas sobre un aviso de tu banco o una administración,
                contacta siempre desde su aplicación o teléfono oficial.
              </li>
            </ul>
          </section>
        </div>

        <div className="modal-footer">
          <button type="button" className="primary-button" onClick={onClose}>
            Entendido
          </button>
        </div>
      </div>
    </div>
  );
}
