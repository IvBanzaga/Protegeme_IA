const ICONS = {
  message: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M4 5h16v11H9l-5 4V5Z" />
      <path d="M8 9h8M8 12.5h5" />
    </svg>
  ),
  mail: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3.5 7 8.5 6 8.5-6" />
    </svg>
  ),
  link: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
      <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
    </svg>
  ),
  image: (
    <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <rect x="3" y="4" width="18" height="16" rx="2" />
      <circle cx="9" cy="10" r="1.5" />
      <path d="m21 15-4.5-4.5L7 20" />
    </svg>
  ),
};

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
      className={`option-card${available ? ' option-card--available' : ''}`}
      aria-disabled={available ? undefined : 'true'}
      disabled={!available}
      onClick={available ? onSelect : undefined}
    >
      <span className="option-icon" aria-hidden="true">
        {ICONS[icon]}
      </span>
      <span className="option-text">
        <span className="option-title">{title}</span>
        <span className="option-description">{description}</span>
      </span>
      <span
        className={`option-tag${available ? ' option-tag--available' : ''}`}
      >
        {available ? 'Disponible' : 'Próximamente'}
      </span>
    </button>
  );
}
