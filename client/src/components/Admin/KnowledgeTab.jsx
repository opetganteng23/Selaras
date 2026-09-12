import { useEffect, useRef, useState } from 'react';
import { adminFetch, adminJson } from '../../services/adminApi';
import { theme } from '../../styles/theme';

const CATEGORIES = [
  'kbgo_type',
  'action_guide',
  'platform_report',
  'legal_info',
  'emotional_support',
  'evidence_guide',
  'referral',
];

const emptyForm = { category: 'action_guide', title: '', content: '', tags: '', riskLevels: '' };

export default function KnowledgeTab() {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState('');
  const [uploadMessage, setUploadMessage] = useState('');
  const fileInputRef = useRef(null);

  const loadEntries = async () => {
    setLoading(true);
    try {
      const data = await adminJson('/api/admin/knowledge');
      setEntries(data.entries);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEntries();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await adminJson('/api/admin/knowledge', {
        method: 'POST',
        body: JSON.stringify({
          category: form.category,
          title: form.title,
          content: form.content,
          tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
          riskLevels: form.riskLevels.split(',').map((t) => t.trim()).filter(Boolean),
        }),
      });
      setForm(emptyForm);
      await loadEntries();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (id) => {
    try {
      await adminJson(`/api/admin/knowledge/${id}`, { method: 'DELETE' });
      await loadEntries();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleToggleActive = async (entry) => {
    try {
      await adminJson(`/api/admin/knowledge/${entry._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !entry.isActive }),
      });
      await loadEntries();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setUploadMessage('');
    setError('');

    const formData = new FormData();
    formData.append('file', file);

    try {
      const res = await adminFetch('/api/admin/knowledge/upload', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah file');
      setUploadMessage(`Berhasil menambahkan ${data.inserted} entri`);
      await loadEntries();
    } catch (err) {
      setError(err.message);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div>
      <h2 style={sectionTitle}>Unggah Basis Pengetahuan, format JSON</h2>
      <p style={{ fontSize: 12, color: theme.textMuted, margin: '0 0 10px' }}>
        File JSON berisi array objek dengan field category, title, content, tags, dan riskLevels.
      </p>
      <input ref={fileInputRef} type="file" accept="application/json" onChange={handleFileUpload} style={{ marginBottom: 20, fontSize: 13 }} />
      {uploadMessage && <p style={{ color: '#166534', fontSize: 13 }}>{uploadMessage}</p>}

      <h2 style={sectionTitle}>Tambah Entri Manual</h2>
      <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 520, marginBottom: 24 }}>
        <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} style={fieldStyle}>
          {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
        <input
          placeholder="Judul"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
          style={fieldStyle}
        />
        <textarea
          placeholder="Konten"
          rows={4}
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          required
          style={{ ...fieldStyle, resize: 'vertical' }}
        />
        <input
          placeholder="Tag, pisahkan dengan koma"
          value={form.tags}
          onChange={(e) => setForm({ ...form, tags: e.target.value })}
          style={fieldStyle}
        />
        <input
          placeholder="Level risiko relevan, pisahkan dengan koma"
          value={form.riskLevels}
          onChange={(e) => setForm({ ...form, riskLevels: e.target.value })}
          style={fieldStyle}
        />
        <button type="submit" style={buttonStyle}>Tambah Entri</button>
      </form>

      {error && <p style={{ color: '#991b1b', fontSize: 13 }}>{error}</p>}

      <h2 style={sectionTitle}>Daftar Entri</h2>
      {loading ? (
        <p style={{ fontSize: 13, color: theme.textMuted }}>Memuat...</p>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {entries.map((entry) => (
            <div key={entry._id} style={{ border: `1px solid ${theme.border}`, borderRadius: 10, padding: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
                <div>
                  <strong style={{ fontSize: 13 }}>{entry.title}</strong>
                  <div style={{ fontSize: 11, color: theme.textMuted }}>{entry.category}</div>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <button onClick={() => handleToggleActive(entry)} style={linkButton}>
                    {entry.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                  </button>
                  <button onClick={() => handleDelete(entry._id)} style={{ ...linkButton, color: '#991b1b' }}>
                    Hapus
                  </button>
                </div>
              </div>
              <p style={{ fontSize: 12, color: theme.text, margin: '8px 0 0', lineHeight: 1.5 }}>{entry.content}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

const sectionTitle = { fontSize: 14, fontWeight: 600, margin: '0 0 8px' };
const fieldStyle = {
  padding: '9px 12px',
  borderRadius: 8,
  border: '1px solid #d9d7cf',
  fontSize: 13,
  fontFamily: 'inherit',
};
const buttonStyle = {
  background: theme.primary,
  color: '#ffffff',
  border: 'none',
  borderRadius: 8,
  padding: '9px 18px',
  fontSize: 13,
  fontWeight: 600,
  cursor: 'pointer',
  fontFamily: 'inherit',
  alignSelf: 'flex-start',
};
const linkButton = {
  background: 'transparent',
  border: 'none',
  color: theme.primaryDark,
  cursor: 'pointer',
  fontSize: 12,
  fontFamily: 'inherit',
  padding: 0,
};
