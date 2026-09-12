import { Navigate } from 'react-router-dom';
import useAuthStore from '../../store/authStore';
import { theme } from '../../styles/theme';

export default function ProtectedRoute({ children }) {
  const { isReady, accessToken, user } = useAuthStore();

  if (!isReady) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: theme.background, color: theme.textMuted, fontSize: 14 }}>
        Memuat...
      </div>
    );
  }

  if (!accessToken || !user || user.role !== 'admin') {
    return <Navigate to="/admin/login" replace />;
  }

  return children;
}
