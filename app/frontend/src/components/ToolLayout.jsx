import { ToolIcon } from './BrandLogo.jsx';

export default function ToolLayout({
  icon,
  category,
  titleId,
  title,
  description,
  privacyNotice,
  scopeTitle,
  scopeItems = [],
  onBack,
  children,
  result,
}) {
  return (
    <section className="tool-section" aria-labelledby={titleId}>
      <div className="tool-topbar">
        <button type="button" className="back-link" onClick={onBack}>
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M12.5 5 7.5 10l5 5" />
          </svg>
          <span>Volver a las opciones</span>
        </button>
      </div>

      <div className="tool-header">
        <span className={`tool-header-icon tool-header-icon--${icon}`} aria-hidden="true">
          <ToolIcon name={icon} />
        </span>
        <div className="tool-header-copy">
          <p className="tool-kicker">{category}</p>
          <h2 id={titleId}>{title}</h2>
          <p className="tool-subtitle">{description}</p>
        </div>
      </div>

      <div className="tool-workspace">
        <div className="tool-main">
          {children}
          {result}
        </div>

        <aside className="tool-aside" aria-label="Información de privacidad y alcance">
          <div className="aside-block">
            <h3 className="aside-heading">Privacidad y alcance</h3>
            <p className="privacy-notice" role="note">
              {privacyNotice}
            </p>
          </div>

          {scopeItems.length > 0 && (
            <div className="aside-block aside-block--separated">
              <h3 className="aside-heading">{scopeTitle}</h3>
              <ul className="aside-checklist">
                {scopeItems.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
