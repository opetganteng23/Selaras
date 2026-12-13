import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { adminJson } from '../services/adminApi';
import useAuthStore from '../store/authStore';
import AuthShell from '../components/Admin/AuthShell';
import OtpBoxes from '../components/Admin/OtpBoxes';

const SIDE_POINTS = [
  'Pendaftaran ditinjau sebelum akses diberikan',
  'Kata sandi kamu dienkripsi dan tidak pernah terlihat siapa pun',
  'Verifikasi email wajib untuk setiap akun baru',
];

export default function AdminRegister() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  const [step, setStep] = useState('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Kata sandi dan ulangi kata sandi tidak sama');
      return;
    }

    setLoading(true);
    try {
      await adminJson('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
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
      const data = await adminJson('/api/auth/register/verify', {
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
      await adminJson('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
      });
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="bb-page">
      <AuthShell
        quote="Menjadi pendamping bukan soal punya semua jawaban, tapi bersedia hadir mendengarkan."
        points={SIDE_POINTS}
      >
        {step === 'form' && (
          <form onSubmit={handleRegister}>
            <button type="button" className="back" onClick={() => navigate('/')}>Kembali ke beranda</button>
            <h1>Daftar sebagai pendamping</h1>
            <p className="hint">Buat akun untuk mengelola kasus, basis pengetahuan, dan konfigurasi chatbot.</p>
            <div className="field">
              <label htmlFor="reg-name">Nama lengkap</label>
              <input id="reg-name" autoComplete="name" type="text" placeholder="Nama kamu" value={name} onChange={(e) => setName(e.target.value)} required />
            </div>
            <div className="field">
              <label htmlFor="reg-email">Email</label>
              <input id="reg-email" autoComplete="email" type="email" placeholder="nama@lembaga.org" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="field-row">
              <div className="field">
                <label htmlFor="reg-password">Kata sandi</label>
                <input id="reg-password" autoComplete="new-password" type="password" placeholder="Minimal 6 karakter" value={password} onChange={(e) => setPassword(e.target.value)} minLength={6} required />
              </div>
              <div className="field">
                <label htmlFor="reg-password2">Ulangi kata sandi</label>
                <input id="reg-password2" autoComplete="new-password" type="password" placeholder="Ulangi kata sandi" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} minLength={6} required />
              </div>
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-full" disabled={loading}>
              {loading ? 'Memproses...' : 'Buat akun dan kirim kode'}
            </button>
            <div className="switch-line">
              Sudah punya akun, <span className="link" onClick={() => navigate('/admin/login')}>masuk di sini</span>
            </div>
          </form>
        )}

        {step === 'otp' && (
          <form onSubmit={handleVerify}>
            <button type="button" className="back" onClick={() => setStep('form')}>Ubah data pendaftaran</button>
            <h1>Verifikasi email kamu</h1>
            <p className="hint">Kami mengirim kode 6 digit ke <b>{email}</b>. Masukkan kode untuk mengaktifkan akun.</p>
            <OtpBoxes value={code} onChange={setCode} />
            <div className="otp-meta">
              Kode berlaku selama <b>5 menit</b>.{' '}
              <button type="button" className="resend" onClick={handleResend}>Kirim ulang kode</button>
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-full" disabled={loading || code.length < 6}>
              {loading ? 'Mengaktifkan...' : 'Aktifkan akun'}
            </button>
          </form>
        )}
      </AuthShell>
    </div>
  );
}
