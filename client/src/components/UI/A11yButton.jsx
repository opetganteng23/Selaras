import useA11yStore from '../../store/a11yStore';

// Opens the accessibility and privacy panel.
export default function A11yButton({ className = '' }) {
  const openPanel = useA11yStore((s) => s.openPanel);
  return (
    <button
      type="button"
      className={`a11y-btn ${className}`}
      onClick={openPanel}
      aria-haspopup="dialog"
      aria-label="Aksesibilitas dan privasi"
      title="Aksesibilitas dan privasi"
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="4.5" r="2" fill="currentColor" />
        <path d="M4.5 8.5c2.4.7 4.9 1 7.5 1s5.1-.3 7.5-1M12 9.5V14m0 0l-3 6.5M12 14l3 6.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
  );
}
