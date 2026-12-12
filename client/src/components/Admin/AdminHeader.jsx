import { useNavigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import logoMark from '../../assets/logo-mark.png';
import { SITE_NAME } from '../../config/brand';

export default function AdminHeader() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  const handleLogout = async () => {
    await logout();
    navigate('/admin/login');
  };

  return (
    <div className="admin-header">
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div className="brand"><img src={logoMark} alt="" /><span>{SITE_NAME}</span></div>
        <span className="tag">Panel Admin</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
        <span className="user">{user?.name}</span>
        <button className="logout" onClick={handleLogout}>Keluar</button>
      </div>
    </div>
  );
}
