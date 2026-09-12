import { useState } from 'react';
import { theme } from '../../styles/theme';

export default function InputBar({ onSend, disabled }) {
  const [value, setValue] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue('');
  };

  return (
    <form onSubmit={handleSubmit} style={{ padding: 12, display: 'flex', gap: 8, borderTop: '1px solid #e5e7eb' }}>
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Ketik pesanmu di sini"
        disabled={disabled}
        style={{
          flex: 1,
          padding: '10px 14px',
          borderRadius: 24,
          border: '1px solid #d1d5db',
          fontSize: 14,
          outline: 'none',
          fontFamily: 'inherit',
        }}
      />
      <button
        type="submit"
        disabled={disabled || !value.trim()}
        style={{
          background: theme.primary,
          color: '#ffffff',
          border: 'none',
          borderRadius: 24,
          padding: '10px 22px',
          cursor: disabled || !value.trim() ? 'not-allowed' : 'pointer',
          opacity: disabled || !value.trim() ? 0.6 : 1,
          fontWeight: 600,
          fontSize: 14,
          fontFamily: 'inherit',
        }}
      >
        Kirim
      </button>
    </form>
  );
}
