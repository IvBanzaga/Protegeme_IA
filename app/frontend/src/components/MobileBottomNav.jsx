const BOTTOM_NAV_ITEMS = [
  { id: null, label: 'Inicio', icon: 'home' },
  { id: 'message', label: 'Mensajes', icon: 'message' },
  { id: 'email', label: 'Correos', icon: 'mail' },
  { id: 'url', label: 'Enlaces', icon: 'link' },
  { id: 'image', label: 'Capturas', icon: 'image' },
];

function BottomNavIcon({ name, active }) {
  switch (name) {
    case 'home':
      return active ? (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path
            d="M11.3 3.4a1.1 1.1 0 0 1 1.4 0l7.6 6.5a1 1 0 0 1 .35.76V19a2 2 0 0 1-2 2h-4.15a.75.75 0 0 1-.75-.75v-4.5a1.75 1.75 0 0 0-3.5 0v4.5a.75.75 0 0 1-.75.75H5.35a2 2 0 0 1-2-2v-8.34a1 1 0 0 1 .35-.76l7.6-6.5Z"
            fill="currentColor"
            stroke="none"
          />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M3.75 10.5 12 3.5l8.25 7V19a1.75 1.75 0 0 1-1.75 1.75h-4.25v-5a2.25 2.25 0 0 0-4.5 0v5H5.5A1.75 1.75 0 0 1 3.75 19v-8.5Z" />
        </svg>
      );
    case 'message':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M5 5.5h14a1.5 1.5 0 0 1 1.5 1.5v8.5A1.5 1.5 0 0 1 19 17H9.5L5 20.5V7A1.5 1.5 0 0 1 6.5 5.5Z" />
        </svg>
      );
    case 'mail':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <rect x="3.25" y="5.25" width="17.5" height="13.5" rx="2.2" />
          <path d="m4 7 8 5.75L20 7" />
        </svg>
      );
    case 'link':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M10 14a4 4 0 0 0 5.66 0l2.84-2.84a4 4 0 0 0-5.66-5.66l-1.1 1.1" />
          <path d="M14 10a4 4 0 0 0-5.66 0L5.5 12.84a4 4 0 0 0 5.66 5.66l1.1-1.1" />
        </svg>
      );
    case 'image':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <rect x="3.5" y="4.5" width="17" height="15" rx="2.2" />
          <circle cx="8.8" cy="9.8" r="1.5" />
          <path d="m20.5 15.2-4.6-4.6-7.6 7.6" />
        </svg>
      );
    default:
      return null;
  }
}

export default function MobileBottomNav({ activeTool, onNavigate }) {
  return (
    <nav className="mobile-bottom-nav" aria-label="Navegación inferior">
      {BOTTOM_NAV_ITEMS.map((item) => {
        const isActive = activeTool === item.id;
        return (
          <button
            key={item.label}
            type="button"
            className={`mobile-bottom-nav-item${
              isActive ? ' mobile-bottom-nav-item--active' : ''
            }`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => onNavigate(item.id)}
          >
            <span className="mobile-bottom-nav-icon">
              <BottomNavIcon name={item.icon} active={isActive} />
            </span>
            <span className="mobile-bottom-nav-label">{item.label}</span>
          </button>
        );
      })}
    </nav>
  );
}
