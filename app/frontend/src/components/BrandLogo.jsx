export function ShieldMark({ className = 'brand-shield' }) {
  return (
    <svg
      className={className}
      viewBox="0 0 36 36"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path
        d="M18 3.2L6.2 7.8v8.4c0 7.8 5.1 14.6 11.8 16.6 6.7-2 11.8-8.8 11.8-16.6V7.8L18 3.2Z"
        fill="url(#protegeme-shield-bg)"
      />
      <path
        d="M18 5.6L8.4 9.3v6.9c0 6.5 4.2 12.2 9.6 14 5.4-1.8 9.6-7.5 9.6-14V9.3L18 5.6Z"
        stroke="url(#protegeme-shield-ring)"
        strokeWidth="1.25"
      />
      <path
        d="M12.8 18.2l3.4 3.4 7-7.2"
        stroke="#38bdf8"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="23.2" cy="14.4" r="1.4" fill="#e0f2fe" />
      <defs>
        <linearGradient
          id="protegeme-shield-bg"
          x1="6"
          y1="3"
          x2="30"
          y2="32"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#0f3d68" />
          <stop offset="1" stopColor="#08233f" />
        </linearGradient>
        <linearGradient
          id="protegeme-shield-ring"
          x1="8"
          y1="6"
          x2="28"
          y2="30"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#38bdf8" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0284c7" stopOpacity="0.15" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export function ToolIcon({ name, className }) {
  switch (name) {
    case 'message':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M4.5 5.5h15a1.5 1.5 0 0 1 1.5 1.5v8.5a1.5 1.5 0 0 1-1.5 1.5H9.5l-4.5 3.5V7a1.5 1.5 0 0 1 1.5-1.5Z" />
          <path d="M8.5 10h7M8.5 13.5h4.5" />
        </svg>
      );
    case 'mail':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <rect x="3" y="5" width="18" height="14" rx="2.2" />
          <path d="m3.5 7.2 8.5 6 8.5-6" />
        </svg>
      );
    case 'link':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1" />
          <path d="M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1" />
        </svg>
      );
    case 'image':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <rect x="3" y="4.5" width="18" height="15" rx="2.2" />
          <circle cx="8.8" cy="10" r="1.6" />
          <path d="m21 15-4.8-4.8L7.5 19.5" />
        </svg>
      );
    case 'history':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          aria-hidden="true"
          focusable="false"
        >
          <path d="M3.5 12a8.5 8.5 0 1 0 2.5-6.02L3.5 8.5" />
          <path d="M3.5 4.5v4h4" />
          <path d="M12 7.75V12l3 1.75" />
        </svg>
      );
    default:
      return null;
  }
}
