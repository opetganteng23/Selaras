import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminJson } from '../services/adminApi';
import useAuthStore from '../store/authStore';
import { theme } from '../styles/theme';
import AuthLayout from '../components/Admin/AuthLayout';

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

  return (
    <AuthLayout title="Masuk ke Panel Admin">
      {step === 'credentials' && (
        <form onSubmit={handleCredentials} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="email"
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={inputStyle}
          />
          <input
            type="password"
            placeholder="Kata sandi"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={inputStyle}
          />
          {error && <p style={errorStyle}>{error}</p>}
          <button type="submit" disabled={loading} style={buttonStyle(loading)}>
            {loading ? 'Memproses...' : 'Kirim Kode OTP'}
          </button>
          <p style={linkTextStyle}>
            Belum punya akun, <Link to="/admin/register" style={{ color: theme.primaryDark }}>daftar di sini</Link>
          </p>
        </form>
      )}

      {step === 'otp' && (
        <form onSubmit={handleVerify} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, color: theme.textMuted, margin: 0 }}>
            Kode OTP telah dikirim ke {email}. Masukkan kode 6 digit di bawah ini.
          </p>
          <input
            type="text"
            inputMode="numeric"
            placeholder="Kode OTP"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            required
            style={inputStyle}
          />
          {error && <p style={errorStyle}>{error}</p>}
          <button type="submit" disabled={loading} style={buttonStyle(loading)}>
            {loading ? 'Memverifikasi...' : 'Verifikasi dan Masuk'}
          </button>
          <button
            type="button"
            onClick={() => setStep('credentials')}
            style={{ background: 'transparent', border: 'none', color: theme.textMuted, fontSize: 13, cursor: 'pointer', fontFamily: 'inherit' }}
          >
            Kembali
          </button>
        </form>
      )}
    </AuthLayout>
  );
}

export const inputStyle = {
  padding: '10px 14px',
  borderRadius: 10,
  border: `1px solid ${theme.border}`,
  fontSize: 14,
  fontFamily: 'inherit',
  outline: 'none',
};

export const buttonStyle = (loading) => ({
  background: theme.primary,
  color: '#ffffff',
  border: 'none',
  borderRadius: 10,
  padding: '11px 16px',
  fontWeight: 600,
  fontSize: 14,
  cursor: loading ? 'not-allowed' : 'pointer',
  opacity: loading ? 0.7 : 1,
  fontFamily: 'inherit',
});

export const errorStyle = {
  color: '#991b1b',
  fontSize: 13,
  margin: 0,
};

export const linkTextStyle = {
  fontSize: 13,
  color: theme.textMuted,
  margin: 0,
  textAlign: 'center',
};
