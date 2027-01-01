import { ToolIcon } from './BrandLogo.jsx';

export default function ToolLayout({
  icon,
  titleId,
  title,
  description,
  privacyNotice,
  onBack,
  showResult = false,
  onEditInput,
  editInputLabel = 'Modificar contenido enviado',
  children,
  result,
}) {
  return (
    <section className="tool-sheet" aria-labelledby={titleId}>
      <header className="tool-sheet-header">
        <div className="tool-sheet-heading">
          <button
            type="button"
            className="mobile-back-button"
            onClick={onBack}
            aria-label="Volver al panel principal"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
              <path d="M12.5 5 7.5 10l5 5" />
            </svg>
          </button>

          <span className={`tool-sheet-icon tool-sheet-icon--${icon}`} aria-hidden="true">
            <ToolIcon name={icon} />
          </span>

          <div className="tool-sheet-title-wrap">
            <h2 id={titleId}>{title}</h2>
            <p className="tool-sheet-subtitle">{description}</p>
          </div>
        </div>

        <button
          type="button"
          className="sheet-close-button"
          onClick={onBack}
          aria-label="Cerrar ventana"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
      </header>

      <div className="tool-sheet-body">
        {showResult && result ? (
          <div className="tool-sheet-result-view">
            {onEditInput && (
              <div className="result-view-bar">
                <button
                  type="button"
                  className="inline-back-button"
                  onClick={onEditInput}
                >
                  <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                    <path d="M12.5 5 7.5 10l5 5" />
                  </svg>
                  <span>{editInputLabel}</span>
                </button>
              </div>
            )}
            {result}
          </div>
        ) : (
          <>
            {children}
            {privacyNotice && (
              <p className="privacy-notice" role="note">
                {privacyNotice}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
