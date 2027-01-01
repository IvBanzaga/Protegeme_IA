import { useEffect, useRef, useState } from 'react';
import { ShieldMark } from './BrandLogo.jsx';
import { usePWAInstall } from '../hooks/usePWAInstall.js';

function InstallIcon() {
  return (
    <svg
      className="pwa-install-icon"
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 4.25v10.5m0 0-3.75-3.75M12 14.75l3.75-3.75" />
      <path d="M4.5 16.25v1.5A2.25 2.25 0 0 0 6.75 20h10.5a2.25 2.25 0 0 0 2.25-2.25v-1.5" />
    </svg>
  );
}

export default function PWAInstallButton({
  variant = 'header',
  onAction,
  installState,
}) {
  const hookState = usePWAInstall();
  const {
    isInstallable,
    isInstalled,
    isIOS,
    isMobile = false,
    install,
  } = installState || hookState;
  const [showIOSGuide, setShowIOSGuide] = useState(false);
  const closeButtonRef = useRef(null);

  useEffect(() => {
    if (!showIOSGuide || typeof window === 'undefined') {
      return undefined;
    }

    closeButtonRef.current?.focus();

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setShowIOSGuide(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [showIOSGuide]);

  if (isInstalled || isMobile) {
    return null;
  }

  async function handleInstallClick() {
    onAction?.();
    await install();
  }

  function handleOpenIOSGuide() {
    onAction?.();
    setShowIOSGuide(true);
  }

  const buttonClassName =
    variant === 'menu'
      ? 'mobile-compact-item mobile-compact-install'
      : 'pwa-install-trigger';

  if (isInstallable) {
    return (
      <button
        type="button"
        className={buttonClassName}
        onClick={handleInstallClick}
      >
        <InstallIcon />
        <span className="pwa-install-label">Instalar app</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          className={buttonClassName}
          onClick={handleOpenIOSGuide}
        >
          <InstallIcon />
          <span className="pwa-install-label">Instalar en iOS</span>
        </button>

        {showIOSGuide && (
          <div
            className="modal-backdrop"
            role="presentation"
            onClick={(event) => {
              if (event.target === event.currentTarget) {
                setShowIOSGuide(false);
              }
            }}
          >
            <div
              className="modal-dialog pwa-ios-dialog"
              role="dialog"
              aria-modal="true"
              aria-labelledby="pwa-ios-guide-title"
            >
              <div className="modal-header">
                <div className="modal-title-group">
                  <ShieldMark className="modal-shield" />
                  <div>
                    <h2 id="pwa-ios-guide-title">Instalar en iPhone o iPad</h2>
                    <p className="modal-subtitle">
                      Añade ProtegeMe AI a tu pantalla de inicio desde Safari
                    </p>
                  </div>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  className="modal-close"
                  onClick={() => setShowIOSGuide(false)}
                  aria-label="Cerrar instrucciones de instalación"
                >
                  <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                    <path d="M6 6l12 12M18 6 6 18" />
                  </svg>
                </button>
              </div>

              <div className="modal-body">
                <ol className="pwa-ios-steps">
                  <li>
                    Pulsa el botón <strong>Compartir</strong> en la barra inferior
                    o superior de Safari.
                  </li>
                  <li>
                    Desplázate hacia abajo y selecciona{' '}
                    <strong>Añadir a pantalla de inicio</strong>.
                  </li>
                  <li>
                    Pulsa <strong>Añadir</strong> para abrir ProtegeMe AI como una
                    aplicación independiente.
                  </li>
                </ol>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="primary-button"
                  onClick={() => setShowIOSGuide(false)}
                >
                  Entendido
                </button>
              </div>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
