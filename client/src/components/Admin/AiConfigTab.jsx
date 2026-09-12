import { useEffect, useState } from 'react';
import { adminJson } from '../../services/adminApi';
import { theme } from '../../styles/theme';

export default function AiConfigTab() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    adminJson('/api/admin/ai-config')
      .then((data) => setConfig(data.config))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const data = await adminJson('/api/admin/ai-config', {
        method: 'PUT',
        body: JSON.stringify({
          model: config.model,
          temperature: Number(config.temperature),
          maxTokens: Number(config.maxTokens),
          extraInstructions: config.extraInstructions,
        }),
      });
      setConfig(data.config);
      setSuccess('Konfigurasi berhasil disimpan');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <p style={{ fontSize: 13, color: theme.textMuted }}>Memuat...</p>;
  if (!config) return null;

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 520 }}>
      <h2 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Konfigurasi Model AI</h2>

      <label style={labelStyle}>
        Model Groq
        <input
          value={config.model}
          onChange={(e) => setConfig({ ...config, model: e.target.value })}
          style={fieldStyle}
        />
      </label>

      <label style={labelStyle}>
        Temperature, 0 sampai 1
        <input
          type="number"
          step="0.1"
          min="0"
          max="1"
          value={config.temperature}
          onChange={(e) => setConfig({ ...config, temperature: e.target.value })}
          style={fieldStyle}
        />
      </label>

      <label style={labelStyle}>
        Maksimal token
        <input
          type="number"
          min="128"
          max="4096"
          value={config.maxTokens}
          onChange={(e) => setConfig({ ...config, maxTokens: e.target.value })}
          style={fieldStyle}
        />
      </label>

      <label style={labelStyle}>
        Instruksi tambahan untuk chatbot
        <textarea
          rows={6}
          value={config.extraInstructions || ''}
          onChange={(e) => setConfig({ ...config, extraInstructions: e.target.value })}
          style={{ ...fieldStyle, resize: 'vertical' }}
          placeholder="Instruksi tambahan yang akan disisipkan ke system prompt chatbot"
        />
      </label>

      {error && <p style={{ color: '#991b1b', fontSize: 13, margin: 0 }}>{error}</p>}
      {success && <p style={{ color: '#166534', fontSize: 13, margin: 0 }}>{success}</p>}

      <button type="submit" disabled={saving} style={buttonStyle}>
        {saving ? 'Menyimpan...' : 'Simpan Konfigurasi'}
      </button>
    </form>
  );
}

const labelStyle = { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 13, color: theme.textMuted, fontWeight: 500 };
const fieldStyle = {
  padding: '9px 12px',
  borderRadius: 8,
  border: '1px solid #d9d7cf',
  fontSize: 13,
  fontFamily: 'inherit',
  color: theme.text,
};
const buttonStyle = {
  background: theme.primary,
  color: '#ffffff',
  border: 'none',
  borderRadius: 8,
  padding: '10px 18px',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
  alignSelf: 'flex-start',
};
