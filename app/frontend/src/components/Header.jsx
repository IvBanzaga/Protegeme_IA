import { ShieldMark } from './BrandLogo.jsx';

const NAV_ITEMS = [
  { id: 'message', label: 'Mensaje' },
  { id: 'email', label: 'Correo' },
  { id: 'url', label: 'Enlace' },
  { id: 'image', label: 'Captura' },
];

export default function Header({ activeTool, onNavigate, onOpenHelp }) {
  return (
    <header className="site-header">
      <div className="site-header-inner">
        <button
          type="button"
          className="brand-link"
          onClick={() => onNavigate(null)}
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
                onClick={() => onNavigate(item.id)}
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
            onClick={onOpenHelp}
          >
            Ayuda
          </button>
        </div>
      </div>
    </header>
  );
}
