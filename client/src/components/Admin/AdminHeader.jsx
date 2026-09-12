import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { theme } from '../../styles/theme';
import logo from '../../assets/logo.png';

export default function AdminHeader() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div
      style={{
        padding: '14px 24px',
        background: theme.primary,
        color: '#ffffff',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: 12,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <img src={logo} alt="Berani Bicara" style={{ height: 26, width: 'auto' }} />
        <span style={{ fontSize: 13, opacity: 0.9 }}>Panel Admin</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 13 }}>{user?.name}</span>
        <button
          onClick={handleLogout}
          style={{
            background: 'rgba(255,255,255,0.15)',
            color: '#ffffff',
            border: '1px solid rgba(255,255,255,0.4)',
            borderRadius: 8,
            padding: '6px 14px',
            fontSize: 13,
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontWeight: 500,
          }}
        >
          Keluar
        </button>
      </div>
    </div>
  );
}
