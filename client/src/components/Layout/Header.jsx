import { quickExit } from '../../utils/quickExit';

export default function Header() {
  return (
    <div
      style={{
        padding: '14px 20px',
        background: '#6d28d9',
        color: '#ffffff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <strong style={{ fontWeight: 600, fontSize: 15 }}>Pendamping KBGO</strong>
      <button
        onClick={quickExit}
        style={{
          background: '#dc2626',
          color: '#ffffff',
          border: 'none',
          borderRadius: 8,
          padding: '8px 16px',
          cursor: 'pointer',
          fontWeight: 600,
          fontFamily: 'inherit',
          fontSize: 13,
        }}
      >
        Keluar Cepat
      </button>
    </div>
  );
}
