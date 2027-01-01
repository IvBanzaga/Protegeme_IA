import { useEffect, useRef, useState } from 'react';
import { ShieldMark } from './BrandLogo.jsx';
import PWAInstallButton from './PWAInstallButton.jsx';

const NAV_ITEMS = [
  { id: 'message', label: 'Mensaje' },
  { id: 'email', label: 'Correo' },
  { id: 'url', label: 'Enlace' },
  { id: 'image', label: 'Captura' },
];

export default function Header({
  activeTool,
  onNavigate,
  onOpenHelp,
  historyCount = 0,
}) {
  const [menuOpen, setMenuOpen] = useState(false);
  const headerRef = useRef(null);

  useEffect(() => {
    if (!menuOpen || typeof window === 'undefined') {
      return undefined;
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    function handlePointerDown(event) {
      if (headerRef.current && !headerRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    }

    window.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [menuOpen]);

  function handleNavigate(toolId) {
    setMenuOpen(false);
    onNavigate(toolId);
  }

  function handleHelp() {
    setMenuOpen(false);
    onOpenHelp();
  }

  const isHistoryActive = activeTool === 'history';

  return (
    <header className="site-header" ref={headerRef}>
      <div className="site-header-inner">
        <button
          type="button"
          className="brand-link"
          onClick={() => handleNavigate(null)}
          aria-label="ProtegeMe AI, ir al panel principal"
        >
          <ShieldMark />
          <span className="brand-wordmark">ProtegeMe AI</span>
        </button>

        <nav className="primary-nav" aria-label="Acceso rápido a herramientas">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTool === item.id;
            return (
              <button
                key={item.id}
                type="button"
                className={`nav-link${isActive ? ' nav-link--active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleNavigate(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <PWAInstallButton variant="header" />

          <button
            type="button"
            className={`history-trigger${
              isHistoryActive ? ' history-trigger--active' : ''
            }`}
            aria-current={isHistoryActive ? 'page' : undefined}
            onClick={() => handleNavigate('history')}
          >
            <svg
              className="history-trigger-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6.02L3.5 8.5" />
              <path d="M3.5 4.5v4h4" />
              <path d="M12 7.75V12l3 1.75" />
            </svg>
            <span className="history-trigger-label">Historial</span>
            {historyCount > 0 && (
              <span className="history-trigger-count tabular-value">
                {historyCount}
              </span>
            )}
          </button>

          <button
            type="button"
            className="help-trigger"
            aria-label="Abrir ayuda y guía de uso"
            onClick={handleHelp}
          >
            <svg
              className="help-trigger-icon"
              viewBox="0 0 24 24"
              aria-hidden="true"
              focusable="false"
            >
              <circle cx="12" cy="12" r="9.25" />
              <path d="M9.6 9.35a2.45 2.45 0 0 1 4.73.85c0 1.45-1.5 2.05-2.08 2.55-.2.17-.25.35-.25.75" />
              <circle cx="12" cy="16.5" r="0.7" fill="currentColor" stroke="none" />
            </svg>
            <span className="help-trigger-label">Ayuda</span>
          </button>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-compact-menu"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M6 6l12 12M18 6 6 18" />
              </svg>
            ) : (
              <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
                <path d="M4 7h16M4 12h16M4 17h16" />
              </svg>
            )}
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="mobile-compact-menu"
          className="mobile-compact-menu"
          aria-label="Menú compacto"
        >
          <div className="mobile-compact-grid">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTool === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`mobile-compact-item${
                    isActive ? ' mobile-compact-item--active' : ''
                  }`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleNavigate(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={`mobile-compact-item mobile-compact-history${
              isHistoryActive ? ' mobile-compact-item--active' : ''
            }`}
            aria-current={isHistoryActive ? 'page' : undefined}
            onClick={() => handleNavigate('history')}
          >
            Historial local{historyCount > 0 ? ` (${historyCount})` : ''}
          </button>
          <button
            type="button"
            className="mobile-compact-help"
            onClick={handleHelp}
          >
            Ayuda y guía de uso
          </button>
        </nav>
      )}
    </header>
  );
}
