import { useEffect, useState } from 'react';
import { adminJson } from '../../services/adminApi';
import { theme } from '../../styles/theme';

const emptyForm = { name: '', email: '', password: '', role: 'pendamping' };

export default function UsersTab() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState(emptyForm);
  const [submitting, setSubmitting] = useState(false);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const data = await adminJson('/api/admin/users');
      setUsers(data.users);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await adminJson('/api/admin/users', {
        method: 'POST',
        body: JSON.stringify(form),
      });
      setForm(emptyForm);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user) => {
    try {
      await adminJson(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isActive: !user.isActive }),
      });
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleRoleChange = async (user, role) => {
    try {
      await adminJson(`/api/admin/users/${user.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      });
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDelete = async (user) => {
    try {
      await adminJson(`/api/admin/users/${user.id}`, { method: 'DELETE' });
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div>
      <h2 style={sectionTitle}>Tambah Pengguna</h2>
      <form onSubmit={handleCreate} style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginBottom: 24 }}>
        <input
          placeholder="Nama"
          value={form.name}
          onChange={(e) => setForm({ ...form, name: e.target.value })}
          required
          style={fieldStyle}
        />
        <input
          type="email"
          placeholder="Email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          required
          style={fieldStyle}
        />
        <input
          type="password"
          placeholder="Kata sandi"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          minLength={6}
          required
          style={fieldStyle}
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value })}
          style={fieldStyle}
        >
          <option value="pendamping">Pendamping</option>
          <option value="admin">Admin</option>
        </select>
        <button type="submit" disabled={submitting} style={buttonStyle}>
          {submitting ? 'Menyimpan...' : 'Tambah'}
        </button>
      </form>

      {error && <p style={{ color: '#991b1b', fontSize: 13 }}>{error}</p>}

      <h2 style={sectionTitle}>Daftar Pengguna</h2>
      {loading ? (
        <p style={{ fontSize: 13, color: theme.textMuted }}>Memuat...</p>
      ) : (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
            <thead>
              <tr style={{ textAlign: 'left', borderBottom: `1px solid ${theme.border}` }}>
                <th style={thStyle}>Nama</th>
                <th style={thStyle}>Email</th>
                <th style={thStyle}>Peran</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Aksi</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} style={{ borderBottom: `1px solid ${theme.border}` }}>
                  <td style={tdStyle}>{u.name}</td>
                  <td style={tdStyle}>{u.email}</td>
                  <td style={tdStyle}>
                    <select value={u.role} onChange={(e) => handleRoleChange(u, e.target.value)} style={{ fontFamily: 'inherit', fontSize: 13 }}>
                      <option value="pendamping">Pendamping</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td style={tdStyle}>{u.isActive === false ? 'Nonaktif' : 'Aktif'}</td>
                  <td style={tdStyle}>
                    <button onClick={() => handleToggleActive(u)} style={linkButton}>
                      {u.isActive === false ? 'Aktifkan' : 'Nonaktifkan'}
                    </button>
                    <button onClick={() => handleDelete(u)} style={{ ...linkButton, color: '#991b1b' }}>
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const sectionTitle = { fontSize: 14, fontWeight: 600, margin: '0 0 12px' };
const fieldStyle = {
  padding: '9px 12px',
  borderRadius: 8,
  border: '1px solid #d9d7cf',
  fontSize: 13,
  fontFamily: 'inherit',
  minWidth: 140,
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
};
const thStyle = { padding: '8px 10px', fontWeight: 600, color: theme.textMuted };
const tdStyle = { padding: '8px 10px' };
const linkButton = {
  background: 'transparent',
  border: 'none',
  color: theme.primaryDark,
  cursor: 'pointer',
  fontSize: 12,
  fontFamily: 'inherit',
  marginRight: 10,
  padding: 0,
};
