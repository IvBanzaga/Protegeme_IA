import { ToolIcon } from './BrandLogo.jsx';

export default function AnalyzeOption({
  icon,
  title,
  description,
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
      <span className={`option-icon option-icon--${icon}`} aria-hidden="true">
        <ToolIcon name={icon} />
      </span>

      <span className="option-text">
        <span className="option-title">{title}</span>
        <span className="option-description">{description}</span>
      </span>

      <span className="option-cta" aria-hidden="true">
        <span
          className={`option-tag${available ? ' option-tag--available' : ''}`}
        >
          {available ? 'Abrir' : 'Próximamente'}
        </span>
        <svg viewBox="0 0 20 20" focusable="false">
          <path d="M7.5 5 12.5 10l-5 5" />
        </svg>
      </span>
    </button>
  );
}
