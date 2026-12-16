import { useEffect, useState } from 'react';
import { adminJson } from '../../services/adminApi';
import { theme } from '../../styles/theme';

export default function CasesTab() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('all');

  const loadCases = async () => {
    setLoading(true);
    try {
      const data = await adminJson(`/api/admin/cases${view === 'all' ? '' : `?view=${view}`}`);
      setCases(data.cases);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCases();
  }, [view]);

  const handleStatusChange = async (id, status) => {
    try {
      await adminJson(`/api/admin/cases/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      await loadCases();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p style={{ fontSize: 13, color: theme.textMuted }}>Memuat...</p>;

  return (
    <div>
      <h2 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 8px' }}>Kasus</h2>
      <p style={{ fontSize: 12, color: theme.textMuted, margin: '0 0 10px', lineHeight: 1.5 }}>
        Setiap orang yang bercerita dibuatkan kasus anonim otomatis berisi ringkasan masalah intinya (tanpa nama, kontak, atau isi percakapan). Kasus bertanda "Minta dihubungi" berarti pengguna sendiri meminta bantuan pendamping.
      </p>
      <div style={{ display: 'flex', gap: 6, marginBottom: 12, flexWrap: 'wrap' }}>
        {[['all', 'Semua'], ['contact', 'Minta dihubungi'], ['auto', 'Otomatis']].map(([k, label]) => (
          <button key={k} type="button" onClick={() => setView(k)} aria-pressed={view === k}
            style={{ fontFamily: 'inherit', fontSize: 12, padding: '5px 12px', borderRadius: 999, cursor: 'pointer',
              border: `1px solid ${theme.primary}`, background: view === k ? theme.primary : '#fff', color: view === k ? '#fff' : theme.primary }}>
            {label}
          </button>
        ))}
      </div>
      {error && <p style={{ color: '#991b1b', fontSize: 13 }}>{error}</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {cases.map((c) => (
          <div key={c._id} style={{ border: `1px solid ${theme.border}`, borderRadius: 10, padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <strong style={{ fontSize: 13 }}>
                {c.ticketNumber}{' '}
                <span style={{ fontSize: 11, fontWeight: 600, padding: '2px 8px', borderRadius: 999,
                  background: c.source === 'auto' && !c.contactRequested ? '#eef2ff' : '#fee2e2',
                  color: c.source === 'auto' && !c.contactRequested ? '#3730a3' : '#991b1b' }}>
                  {c.source === 'auto' && !c.contactRequested ? 'Otomatis' : 'Minta dihubungi'}
                </span>
              </strong>
              <select value={c.status} onChange={(e) => handleStatusChange(c._id, e.target.value)} style={{ fontFamily: 'inherit', fontSize: 12 }}>
                <option value="open">Terbuka</option>
                <option value="in_progress">Diproses</option>
                <option value="closed">Selesai</option>
              </select>
            </div>
            <p style={{ fontSize: 12, color: theme.textMuted, margin: '6px 0 0' }}>
              Level risiko: {c.riskLevel || 'tidak diketahui'}
            </p>
            <p style={{ fontSize: 12, color: theme.text, margin: '6px 0 0', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{c.summary}</p>
            {c.userSummary && c.userSummary !== c.summary && (
              <p style={{ fontSize: 12, color: theme.text, margin: '8px 0 0', lineHeight: 1.5, whiteSpace: 'pre-wrap', borderLeft: `3px solid ${theme.primary}`, paddingLeft: 8 }}>
                <strong>Pesan dari pengguna:</strong> {c.userSummary}
              </p>
            )}
          </div>
        ))}
        {cases.length === 0 && <p style={{ fontSize: 13, color: theme.textMuted }}>Belum ada kasus.</p>}
      </div>
    </div>
  );
}
