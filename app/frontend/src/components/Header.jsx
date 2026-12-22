import { useState } from 'react';
import { ShieldMark } from './BrandLogo.jsx';

const NAV_ITEMS = [
  { id: null, label: 'Inicio' },
  { id: 'message', label: 'Mensajes' },
  { id: 'email', label: 'Correos' },
  { id: 'url', label: 'Enlaces' },
  { id: 'image', label: 'Capturas' },
];

export default function Header({ activeTool, onNavigate, onOpenHelp }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function handleSelect(toolId) {
    onNavigate(toolId);
    setMobileMenuOpen(false);
  }

  function handleHelp() {
    setMobileMenuOpen(false);
    onOpenHelp();
  }

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button
          type="button"
          className="brand-link"
          onClick={() => handleSelect(null)}
          aria-label="ProtegeMe AI, volver al inicio"
        >
          <ShieldMark />
          <span className="brand-wordmark">ProtegeMe AI</span>
        </button>

        <nav className="primary-nav" aria-label="Herramientas de análisis">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTool === item.id;
            return (
              <button
                key={item.id ?? 'home'}
                type="button"
                className={`nav-link${isActive ? ' nav-link--active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={() => handleSelect(item.id)}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="header-actions">
          <button
            type="button"
            className="help-trigger"
            onClick={handleHelp}
          >
            Guía de uso
          </button>

          <button
            type="button"
            className="mobile-menu-toggle"
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={mobileMenuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMobileMenuOpen((open) => !open)}
          >
            {mobileMenuOpen ? (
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

      {mobileMenuOpen && (
        <nav
          id="mobile-nav-drawer"
          className="mobile-nav"
          aria-label="Navegación móvil"
        >
          <div className="mobile-nav-links">
            {NAV_ITEMS.map((item) => {
              const isActive = activeTool === item.id;
              return (
                <button
                  key={item.id ?? 'home'}
                  type="button"
                  className={`mobile-nav-link${isActive ? ' mobile-nav-link--active' : ''}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={() => handleSelect(item.id)}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
          <div className="mobile-nav-footer">
            <button
              type="button"
              className="secondary-button mobile-help-button"
              onClick={handleHelp}
            >
              Guía de uso y seguridad
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
