import { useEffect, useState } from 'react';
import { adminJson } from '../../services/adminApi';
import { theme } from '../../styles/theme';

export default function AiConfigTab() {
  const [config, setConfig] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState(null);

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
          effort: config.effort,
          maxTokens: Number(config.maxTokens),
          extraInstructions: config.extraInstructions,
          ...(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
        }),
      });
      setConfig(data.config);
      setApiKey('');
      setSuccess('Konfigurasi berhasil disimpan');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleClearKey = async () => {
    if (!window.confirm('Hapus API key dari panel? Chatbot akan memakai key dari .env server.')) return;
    setError(''); setSuccess('');
    try {
      const data = await adminJson('/api/admin/ai-config', { method: 'PUT', body: JSON.stringify({ clearApiKey: true }) });
      setConfig(data.config);
      setSuccess('API key panel dihapus');
    } catch (err) { setError(err.message); }
  };

  const handleTestKey = async () => {
    setTesting(true); setTestResults(null); setError('');
    try {
      const data = await adminJson('/api/admin/ai-config/test-key', {
        method: 'POST',
        body: JSON.stringify(apiKey.trim() ? { apiKey: apiKey.trim() } : {}),
      });
      setTestResults(data.results);
    } catch (err) { setError(err.message); } finally { setTesting(false); }
  };

  const sourceLabel = { admin: 'Key dari panel', env: 'Key dari .env server', input: 'Key yang diketik', none: 'Tidak ada key' };

  if (loading) return <p style={{ fontSize: 13, color: theme.textMuted }}>Memuat...</p>;
  if (!config) return null;

  return (
    <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: 14, maxWidth: 520 }}>
      <h2 style={{ fontSize: 14, fontWeight: 600, margin: 0 }}>Konfigurasi Model AI</h2>

      <div style={{ ...labelStyle, gap: 8, padding: 12, border: '1px solid #d9d7cf', borderRadius: 8 }}>
        <strong style={{ color: theme.text }}>API key Anthropic</strong>
        <span>
          Panel: {config.apiKeySet ? `tersimpan (…${config.apiKeyHint})` : 'belum diisi'} | .env server: {config.envKeySet ? `ada (…${config.envKeyHint})` : 'belum diisi'}
        </span>
        <span style={{ fontWeight: 400 }}>
          Key panel dipakai lebih dulu. Jika gagal (saldo habis atau tidak valid), otomatis memakai key .env.
        </span>
        <input
          type="password"
          autoComplete="off"
          value={apiKey}
          onChange={(e) => setApiKey(e.target.value)}
          placeholder="Tempel key baru (sk-ant-...) lalu klik Simpan"
          style={fieldStyle}
        />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <button type="button" onClick={handleTestKey} disabled={testing} style={{ ...buttonStyle, background: '#fff', color: theme.primary, border: `1px solid ${theme.primary}` }}>
            {testing ? 'Menguji...' : apiKey.trim() ? 'Tes key yang diketik' : 'Tes key aktif'}
          </button>
          {config.apiKeySet && (
            <button type="button" onClick={handleClearKey} style={{ ...buttonStyle, background: '#fff', color: '#991b1b', border: '1px solid #991b1b' }}>
              Hapus key panel
            </button>
          )}
        </div>
        {testResults && testResults.map((r, i) => (
          <span key={i} style={{ color: r.ok ? '#166534' : '#991b1b', fontWeight: 500 }}>
            {sourceLabel[r.source] || r.source}: {r.ok ? 'valid' : r.message}
          </span>
        ))}
      </div>

      <label style={labelStyle}>
        Model Claude
        <input
          value={config.model}
          onChange={(e) => setConfig({ ...config, model: e.target.value })}
          style={fieldStyle}
        />
      </label>

      <label style={labelStyle}>
        Effort, seberapa dalam model berpikir sebelum menjawab
        <select
          value={config.effort || 'low'}
          onChange={(e) => setConfig({ ...config, effort: e.target.value })}
          style={fieldStyle}
        >
          <option value="low">low, paling cepat dan hemat (disarankan untuk chat)</option>
          <option value="medium">medium</option>
          <option value="high">high, paling teliti tapi lebih lambat</option>
        </select>
      </label>

      <label style={labelStyle}>
        Maksimal token
        <input
          type="number"
          min="1024"
          max="16000"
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
