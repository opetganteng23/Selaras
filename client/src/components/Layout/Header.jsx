import { useNavigate } from 'react-router-dom';
import { quickExit } from '../../utils/quickExit';
import RiskBadge from '../UI/RiskBadge';
import logo from '../../assets/logo.png';

export default function Header({ riskLevel }) {
  const navigate = useNavigate();

  return (
    <div className="chat-header">
      <button className="brand" onClick={() => navigate('/')}>
        <img src={logo} alt="Berani Bicara" />
      </button>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <RiskBadge level={riskLevel} />
        <button className="quick-exit" onClick={quickExit}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4M16 17l5-5-5-5M21 12H9" stroke="#d9622b" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Keluar cepat
        </button>
      </div>
    </div>
  );
}
