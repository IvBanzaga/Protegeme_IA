const TIPS = [
  {
    id: 'no-click',
    title: 'No pulses',
    description: 'Evita abrir enlaces inesperados.',
    icon: 'link-off',
  },
  {
    id: 'protect-keys',
    title: 'Protege tus claves',
    description: 'Nunca compartas contraseñas ni códigos de verificación.',
    icon: 'key-shield',
  },
  {
    id: 'verify',
    title: 'Verifica',
    description: 'Confirma la identidad del remitente por canales oficiales.',
    icon: 'verified',
  },
];

function TipIcon({ name }) {
  switch (name) {
    case 'link-off':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M9.5 14.5a3.75 3.75 0 0 0 5.3 0l2.6-2.6a3.75 3.75 0 0 0-5.3-5.3l-1 1" />
          <path d="M14.5 9.5a3.75 3.75 0 0 0-5.3 0l-2.6 2.6a3.75 3.75 0 0 0 5.3 5.3l1-1" />
          <path d="M4.5 4.5 19.5 19.5" />
        </svg>
      );
    case 'key-shield':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <rect x="4.5" y="10.5" width="15" height="9.5" rx="2.2" />
          <path d="M8 10.5V7.8a4 4 0 1 1 8 0v2.7" />
          <circle cx="12" cy="15.1" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'verified':
      return (
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
          <path d="M12 3.2 5.4 6v5.3c0 4.5 2.8 8.3 6.6 9.5 3.8-1.2 6.6-5 6.6-9.5V6L12 3.2Z" />
          <path d="m9.2 12.1 1.9 1.9 3.8-4" />
        </svg>
      );
    default:
      return null;
  }
}

export default function SecurityTips() {
  return (
    <section className="security-tips" aria-labelledby="security-tips-title">
      <div className="security-tips-header">
        <h2 id="security-tips-title">Consejos para protegerte</h2>
        <p className="security-tips-tagline">
          Tu seguridad empieza antes de hacer clic.
        </p>
      </div>

      <ul className="security-tips-grid">
        {TIPS.map((tip) => (
          <li key={tip.id} className="security-tip-item">
            <span className="security-tip-icon">
              <TipIcon name={tip.icon} />
            </span>
            <div className="security-tip-copy">
              <h3>{tip.title}</h3>
              <p>{tip.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
