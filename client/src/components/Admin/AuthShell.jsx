import logo from '../../assets/logo.png';
import { SITE_NAME } from '../../config/brand';

const CHECK_ICON = (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
    <path d="M5 12l4 4 10-10" stroke="#fff" strokeWidth="2" strokeLinecap="round" />
  </svg>
);

export default function AuthShell({ quote, points, children }) {
  return (
    <div className="auth-wrap">
      <div className="auth-side">
        <div className="brand"><img src={logo} alt={SITE_NAME} /></div>
        <div>
          <div className="quote">{quote}</div>
          <div className="quote-by">Tim {SITE_NAME}</div>
        </div>
        <div className="side-points">
          {points.map((point, i) => (
            <div className="side-point" key={i}>{CHECK_ICON}{point}</div>
          ))}
        </div>
      </div>
      <div className="auth-main">
        <div className="auth-card">{children}</div>
      </div>
    </div>
  );
}
