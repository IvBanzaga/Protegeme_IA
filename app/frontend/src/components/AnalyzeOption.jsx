import { useState } from 'react';
import { ToolIcon } from './BrandLogo.jsx';

export default function AnalyzeOption({
  icon,
  title,
  shortLabel,
  imageSrc,
  available = false,
  onSelect,
}) {
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(imageSrc) && !imageError;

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
      <span className="option-visual" aria-hidden="true">
        {showImage ? (
          <img
            src={imageSrc}
            alt=""
            className="option-illustration"
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
          />
        ) : (
          <span className={`option-icon option-icon--${icon}`}>
            <ToolIcon name={icon} />
          </span>
        )}
      </span>

      {shortLabel && (
        <span className="option-short-label" aria-hidden="true">
          {shortLabel}
        </span>
      )}

      <span className="sr-only">{title}</span>
      <span
        className={`sr-only option-tag${available ? ' option-tag--available' : ''}`}
      >
        {available ? 'Disponible' : 'Próximamente'}
      </span>
    </button>
  );
}
