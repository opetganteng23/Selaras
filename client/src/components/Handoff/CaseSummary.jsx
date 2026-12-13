import { theme } from '../../styles/theme';
import useDialog from '../../hooks/useDialog';

export default function CaseSummary({ ticketNumber, message, onClose }) {
  const ref = useDialog(onClose);
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(17, 24, 39, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 50,
      }}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="case-title"
        aria-describedby="case-desc"
        tabIndex={-1}
        className="modal-card"
        style={{
          background: '#ffffff',
          borderRadius: 16,
          padding: 24,
          maxWidth: 420,
          width: '100%',
          textAlign: 'center',
        }}
      >
        <h2 id="case-title" style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>
          Ringkasan Terkirim
        </h2>
        <p id="case-desc" style={{ fontSize: 13, color: '#4b5563', margin: '0 0 12px' }}>{message}</p>
        <div
          style={{
            background: theme.surface,
            borderRadius: 10,
            padding: '10px 14px',
            fontSize: 14,
            fontWeight: 600,
            marginBottom: 16,
          }}
        >
          Nomor Tiket: {ticketNumber}
        </div>
        <button
          type="button"
          data-autofocus
          onClick={onClose}
          style={{
            background: theme.primary,
            color: '#ffffff',
            border: 'none',
            borderRadius: 8,
            padding: '9px 20px',
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: 13,
            fontWeight: 600,
          }}
        >
          Tutup
        </button>
      </div>
    </div>
  );
}
