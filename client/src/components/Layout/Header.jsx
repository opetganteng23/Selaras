import { quickExit } from '../../utils/quickExit';
import { theme } from '../../styles/theme';
import logo from '../../assets/logo.png';

export default function Header() {
  return (
    <div
      style={{
        padding: '12px 20px',
        background: theme.primary,
        color: '#ffffff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <img src={logo} alt="Berani Bicara" style={{ height: 28, width: 'auto' }} />
      </div>
      <button
        onClick={quickExit}
        style={{
          background: theme.danger,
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
