import { useState } from 'react';
import { theme } from '../../styles/theme';

export default function ConsentModal({ onConfirm, onCancel, loading }) {
  const [summary, setSummary] = useState('');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(17, 24, 39, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 20,
        zIndex: 50,
      }}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: 16,
          padding: 24,
          maxWidth: 480,
          width: '100%',
        }}
      >
        <h2 style={{ fontSize: 16, fontWeight: 600, margin: '0 0 8px' }}>
          Hubungi Pendamping Manusia
        </h2>
        <p style={{ fontSize: 13, color: '#4b5563', lineHeight: 1.6, margin: '0 0 12px' }}>
          Ringkasan singkat percakapanmu akan dikirim ke pendamping manusia untuk membantu
          menindaklanjuti situasimu. Data yang dikirim hanya ringkasan minimal, bukan seluruh
          riwayat percakapan. Kamu dapat mengedit ringkasan sebelum mengirim.
        </p>
        <textarea
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Tuliskan ringkasan singkat situasimu di sini, minimal 10 karakter"
          rows={5}
          style={{
            width: '100%',
            borderRadius: 10,
            border: '1px solid #d1d5db',
            padding: 10,
            fontSize: 13,
            fontFamily: 'inherit',
            resize: 'vertical',
            marginBottom: 16,
          }}
        />
        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            onClick={onCancel}
            disabled={loading}
            style={{
              background: 'transparent',
              color: '#4b5563',
              border: '1px solid #d1d5db',
              borderRadius: 8,
              padding: '9px 16px',
              cursor: 'pointer',
              fontFamily: 'inherit',
              fontSize: 13,
              fontWeight: 500,
            }}
          >
            Batal
          </button>
          <button
            onClick={() => onConfirm(summary)}
            disabled={loading || summary.trim().length < 10}
            style={{
              background: theme.primary,
              color: '#ffffff',
              border: 'none',
              borderRadius: 8,
              padding: '9px 18px',
              cursor: loading || summary.trim().length < 10 ? 'not-allowed' : 'pointer',
              opacity: loading || summary.trim().length < 10 ? 0.6 : 1,
              fontFamily: 'inherit',
              fontSize: 13,
              fontWeight: 600,
            }}
          >
            {loading ? 'Mengirim...' : 'Setuju dan Kirim'}
          </button>
        </div>
      </div>
    </div>
  );
}
