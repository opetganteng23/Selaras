import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { adminJson } from '../services/adminApi';
import useAuthStore from '../store/authStore';
import AuthLayout from '../components/Admin/AuthLayout';
import { inputStyle, buttonStyle, errorStyle, linkTextStyle } from './AdminLogin';
import { theme } from '../styles/theme';

export default function AdminRegister() {
  const navigate = useNavigate();
  const setSession = useAuthStore((s) => s.setSession);

  const [step, setStep] = useState('form');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await adminJson('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, password }),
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

  return (
    <AuthLayout title="Daftar Akun Pendamping">
      {step === 'form' && (
        <form onSubmit={handleRegister} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <input
            type="text"
            placeholder="Nama lengkap"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
            style={inputStyle}
          />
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
            placeholder="Kata sandi, minimal 6 karakter"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
            style={inputStyle}
          />
          {error && <p style={errorStyle}>{error}</p>}
          <button type="submit" disabled={loading} style={buttonStyle(loading)}>
            {loading ? 'Memproses...' : 'Kirim Kode OTP'}
          </button>
          <p style={linkTextStyle}>
            Sudah punya akun, <Link to="/admin/login" style={{ color: theme.primaryDark }}>masuk di sini</Link>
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
        </form>
      )}
    </AuthLayout>
  );
}
