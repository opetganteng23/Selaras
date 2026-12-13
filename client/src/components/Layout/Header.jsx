import { useNavigate } from 'react-router-dom';
import { quickExit } from '../../utils/quickExit';
import RiskBadge from '../UI/RiskBadge';
import A11yButton from '../UI/A11yButton';
import logoMark from '../../assets/logo-mark.png';
import { SITE_NAME } from '../../config/brand';

export default function Header({ riskLevel }) {
  const navigate = useNavigate();

  return (
    <header className="chat-header">
      <div className="chat-header-left">
        <button type="button" className="brand" onClick={() => navigate('/')} aria-label={`${SITE_NAME}, kembali ke beranda`}>
          <img src={logoMark} alt="" />
        </button>
        <button type="button" className="home-link" onClick={() => navigate('/')}>
          Kembali ke beranda
        </button>
      </div>
      <div className="chat-header-right">
        <RiskBadge level={riskLevel} />
        <A11yButton />
        <button
          type="button"
          className="quick-exit"
          onClick={quickExit}
          aria-label="Keluar cepat, pindah ke situs netral dan hapus jejak di perangkat"
        >
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path d="M9 3H5a2 2 0 00-2 2v14a2 2 0 002 2h4M16 17l5-5-5-5M21 12H9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
          Keluar cepat
        </button>
      </div>
    </header>
  );
}
