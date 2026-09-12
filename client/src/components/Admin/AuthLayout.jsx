import { theme } from '../../styles/theme';
import logo from '../../assets/logo.png';

export default function AuthLayout({ title, children }) {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: theme.background,
        padding: 20,
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 16,
          padding: 32,
          maxWidth: 400,
          width: '100%',
          boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 20 }}>
          <img src={logo} alt="Berani Bicara" style={{ height: 36, width: 'auto' }} />
        </div>
        <h1 style={{ fontSize: 16, fontWeight: 600, textAlign: 'center', margin: '0 0 20px', color: theme.text }}>
          {title}
        </h1>
        {children}
      </div>
    </div>
  );
}
