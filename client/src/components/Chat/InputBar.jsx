import { useState } from 'react';
import { AI_NAME } from '../../config/brand';

export default function InputBar({ onSend, disabled }) {
  const [value, setValue] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!value.trim() || disabled) return;
    onSend(value.trim());
    setValue('');
  };

  return (
    <div className="chat-input-wrap">
      <div style={{ width: '100%', maxWidth: 720 }}>
        <form className="chat-input" onSubmit={handleSubmit}>
          <input
            type="text"
            placeholder={`Ceritakan ke ${AI_NAME} di sini...`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            disabled={disabled}
            enterKeyHint="send"
          />
          <button type="submit" className="send-btn" disabled={disabled || !value.trim()} aria-label="Kirim">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none"><path d="M4 12l16-7-6 16-2-7-8-2z" fill="#fff" /></svg>
          </button>
        </form>
        <div className="disclaimer">{AI_NAME} adalah pendamping awal, bukan pengganti bantuan hukum atau psikologis profesional.</div>
      </div>
    </div>
  );
}
