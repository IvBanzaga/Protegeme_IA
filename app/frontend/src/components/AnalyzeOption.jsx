import { ToolIcon } from './BrandLogo.jsx';

export default function AnalyzeOption({
  icon,
  title,
  description,
  scope,
  actionLabel = 'Abrir herramienta',
  available = false,
  onSelect,
}) {
  return (
    <button
      type="button"
      className={`option-card option-card--${icon}${
        available ? ' option-card--available' : ''
      }`}
      aria-disabled={available ? undefined : 'true'}
      disabled={!available}
      onClick={available ? onSelect : undefined}
    >
      <div className="option-card-top">
        <span className={`option-icon option-icon--${icon}`} aria-hidden="true">
          <ToolIcon name={icon} />
        </span>
        <span className="option-arrow" aria-hidden="true">
          <svg viewBox="0 0 20 20" focusable="false">
            <path d="M5 10h10M11 6l4 4-4 4" />
          </svg>
        </span>
      </div>

      <span className="option-text">
        <span className="option-title">{title}</span>
        <span className="option-description">{description}</span>
      </span>

      {scope && (
        <span className="option-scope">
          <span className="option-scope-label">Qué analiza:</span> {scope}
        </span>
      )}

      <span className="option-footer">
        <span
          className={`option-tag${available ? ' option-tag--available' : ''}`}
        >
          {available ? actionLabel : 'Próximamente'}
        </span>
      </span>
    </button>
  );
}
