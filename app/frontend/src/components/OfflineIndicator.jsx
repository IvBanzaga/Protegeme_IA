import { useOnlineStatus } from '../hooks/useOnlineStatus.js';

export default function OfflineIndicator({ isOnlineOverride }) {
  const detectedOnline = useOnlineStatus();
  const isOnline =
    typeof isOnlineOverride === 'boolean' ? isOnlineOverride : detectedOnline;

  if (isOnline) {
    return null;
  }

  return (
    <div className="offline-indicator" role="status" aria-live="polite">
      <span className="offline-indicator-dot" aria-hidden="true" />
      <span>
        Sin conexión — Puedes consultar tu historial local; los nuevos análisis
        requieren internet.
      </span>
    </div>
  );
}
