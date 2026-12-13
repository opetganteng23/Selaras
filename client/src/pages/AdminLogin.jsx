import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminJson } from '../services/adminApi';
import useAuthStore from '../store/authStore';
import AuthShell from '../components/Admin/AuthShell';
import OtpBoxes from '../components/Admin/OtpBoxes';

const SIDE_POINTS = [
  'Verifikasi dua langkah untuk setiap akses',
  'Panel kasus dan basis pengetahuan dalam satu tempat',
  'Akses dibatasi sesuai peran pendamping',
];

export default function AdminLogin() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  const [step, setStep] = useState('credentials');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCredentials = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminJson('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setCode('');
      setStep('otp');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await adminJson('/api/auth/login/verify', {
        method: 'POST',
        body: JSON.stringify({ email, code }),
      });
      setSession(data.accessToken, data.user);
      navigate('/admin');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setError('');
    try {
      await adminJson('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="bb-page">
      <AuthShell
        quote="Setiap pendamping yang masuk membawa ketenangan bagi seseorang yang sedang ketakutan."
        points={SIDE_POINTS}
      >
        {step === 'credentials' && (
          <form onSubmit={handleCredentials}>
            <button type="button" className="back" onClick={() => navigate('/')}>Kembali ke beranda</button>
            <h1>Masuk sebagai pendamping</h1>
            <p className="hint">Masukkan email dan kata sandi akunmu. Kode verifikasi akan dikirim ke email setelahnya.</p>
            <div className="field">
              <label htmlFor="login-email">Email</label>
              <input id="login-email" autoComplete="email" type="email" placeholder="nama@lembaga.org" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="login-password">Kata sandi</label>
              <input id="login-password" autoComplete="current-password" type="password" placeholder="Masukkan kata sandi" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-full" disabled={loading}>
              {loading ? 'Mengirim...' : 'Kirim kode verifikasi'}
            </button>
            <div className="switch-line">
              Belum punya akun, <span className="link" onClick={() => navigate('/admin/register')}>daftar sebagai pendamping</span>
            </div>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerify}>
            <button type="button" className="back" onClick={() => setStep('credentials')}>Ubah email atau kata sandi</button>
            <h1>Verifikasi kode</h1>
            <p className="hint">Kami mengirim kode 6 digit ke <b>{email}</b>. Masukkan kode tersebut untuk masuk.</p>
            <OtpBoxes value={code} onChange={setCode} />
            <div className="otp-meta">
              Kode berlaku selama <b>5 menit</b>.{' '}
              <button type="button" className="resend" onClick={handleResend}>Kirim ulang kode</button>
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-full" disabled={loading || code.length < 6}>
              {loading ? 'Memverifikasi...' : 'Verifikasi dan masuk'}
            </button>
          </form>
        )}
      </AuthShell>
    </div>
  );
}
