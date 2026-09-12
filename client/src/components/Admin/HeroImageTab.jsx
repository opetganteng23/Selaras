import { useEffect, useRef, useState } from 'react';
import { adminFetch, adminJson } from '../../services/adminApi';
import { theme } from '../../styles/theme';

const MAX_SIZE_MB = 2;

export default function HeroImageTab() {
  const [heroImage, setHeroImage] = useState('');
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const fileInputRef = useRef(null);

  const loadImage = async () => {
    setLoading(true);
    try {
      const data = await adminJson('/api/admin/site');
      setHeroImage(data.heroImage || '');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadImage();
  }, []);

  const handleUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setError('');
    setSuccess('');

    if (!file.type.startsWith('image/')) {
      setError('File harus berupa gambar');
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
      setError(`Ukuran gambar maksimal ${MAX_SIZE_MB} MB`);
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    setUploading(true);
    const formData = new FormData();
    formData.append('image', file);

    try {
      const res = await adminFetch('/api/admin/site/hero-image', {
        method: 'POST',
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengunggah gambar');
      setHeroImage(data.heroImage);
      setSuccess('Gambar hero berhasil diperbarui, gambar disimpan sebagai base64.');
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleRemove = async () => {
    setError('');
    setSuccess('');
    try {
      await adminJson('/api/admin/site/hero-image', { method: 'DELETE' });
      setHeroImage('');
      setSuccess('Gambar hero dihapus, tampilan kembali ke bawaan.');
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <p style={{ fontSize: 13, color: theme.textMuted }}>Memuat...</p>;

  return (
    <div style={{ maxWidth: 520 }}>
      <h2 style={{ fontSize: 14, fontWeight: 600, margin: '0 0 8px' }}>Gambar Hero Beranda</h2>
      <p style={{ fontSize: 12, color: theme.textMuted, margin: '0 0 16px' }}>
        Gambar akan tampil di bagian hero halaman beranda, menggantikan ilustrasi bawaan. Diunggah
        sebagai file, lalu disimpan di database dalam format base64. Maksimal {MAX_SIZE_MB} MB.
      </p>

      <div
        style={{
          border: `1px solid ${theme.border}`,
          borderRadius: 14,
          padding: 16,
          marginBottom: 16,
          background: theme.surface,
          minHeight: 160,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {heroImage ? (
          <img src={heroImage} alt="Pratinjau hero" style={{ maxWidth: '100%', maxHeight: 260, borderRadius: 10 }} />
        ) : (
          <p style={{ fontSize: 13, color: theme.textMuted, margin: 0 }}>Belum ada gambar, memakai tampilan bawaan.</p>
        )}
      </div>

      <input ref={fileInputRef} type="file" accept="image/*" onChange={handleUpload} disabled={uploading} style={{ marginBottom: 12, fontSize: 13 }} />

      {error && <p style={{ color: '#991b1b', fontSize: 13, margin: '0 0 10px' }}>{error}</p>}
      {success && <p style={{ color: '#166534', fontSize: 13, margin: '0 0 10px' }}>{success}</p>}

      {heroImage && (
        <button
          onClick={handleRemove}
          style={{
            background: 'transparent',
            border: `1px solid ${theme.border}`,
            color: theme.textMuted,
            borderRadius: 8,
            padding: '8px 16px',
            fontSize: 13,
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          Hapus gambar, kembali ke bawaan
        </button>
      )}
    </div>
  );
}
