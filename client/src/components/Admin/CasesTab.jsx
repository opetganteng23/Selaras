import { useEffect, useState } from 'react';
import { adminJson } from '../../services/adminApi';
import { theme } from '../../styles/theme';

export default function CasesTab() {
  const [cases, setCases] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCases = async () => {
    setLoading(true);
    try {
      const data = await adminJson('/api/admin/cases');
      setCases(data.cases);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCases();
  }, []);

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
      <h2 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 12px' }}>Kasus Handoff</h2>
      {error && <p style={{ color: '#991b1b', fontSize: 13 }}>{error}</p>}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {cases.map((c) => (
          <div key={c._id} style={{ border: `1px solid ${theme.border}`, borderRadius: 10, padding: 12 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <strong style={{ fontSize: 13 }}>{c.ticketNumber}</strong>
              <select value={c.status} onChange={(e) => handleStatusChange(c._id, e.target.value)} style={{ fontFamily: 'inherit', fontSize: 12 }}>
                <option value="open">Terbuka</option>
                <option value="in_progress">Diproses</option>
                <option value="closed">Selesai</option>
              </select>
            </div>
            <p style={{ fontSize: 12, color: theme.textMuted, margin: '6px 0 0' }}>
              Level risiko: {c.riskLevel || 'tidak diketahui'}
            </p>
            <p style={{ fontSize: 12, color: theme.text, margin: '6px 0 0', lineHeight: 1.5 }}>{c.summary}</p>
          </div>
        ))}
        {cases.length === 0 && <p style={{ fontSize: 13, color: theme.textMuted }}>Belum ada kasus.</p>}
      </div>
    </div>
  );
}
