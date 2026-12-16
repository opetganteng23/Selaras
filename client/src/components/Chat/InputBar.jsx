import { useRef, useState } from 'react';
import { AI_NAME } from '../../config/brand';

// The field stays enabled while Si Laras is replying, so keyboard, Braille
// keyboard and screen reader users keep their focus here. Sending simply
// waits until the reply has finished.
export default function InputBar({ onSend, disabled }) {
  const [value, setValue] = useState('');
  const composing = useRef(false);
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (composing.current || !value.trim() || disabled) return;
    onSend(value.trim());
    setValue('');
    inputRef.current?.focus();
  };

  return (
    <div className="chat-input-wrap">
      <div style={{ width: '100%', maxWidth: 720 }}>
        <form className="chat-input" onSubmit={handleSubmit} aria-label={`Kirim pesan ke ${AI_NAME}`}>
          <label htmlFor="chat-message" className="sr-only">Pesanmu untuk {AI_NAME}</label>
          <input
            ref={inputRef}
            id="chat-message"
            type="text"
            placeholder={`Ceritakan ke ${AI_NAME} di sini...`}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onCompositionStart={() => { composing.current = true; }}
            onCompositionEnd={() => { composing.current = false; }}
            aria-describedby="chat-disclaimer"
            enterKeyHint="send"
            autoComplete="off"
            autoCapitalize="sentences"
          />
          <button
            type="submit"
            className="send-btn"
            disabled={disabled || !value.trim()}
            aria-label={disabled ? `Kirim, tunggu ${AI_NAME} selesai membalas` : 'Kirim'}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 12l16-7-6 16-2-7-8-2z" fill="#fff" /></svg>
          </button>
        </form>
        <div className="disclaimer" id="chat-disclaimer">{AI_NAME} adalah pendamping awal, bukan pengganti bantuan hukum atau psikologis profesional. Percakapan ini anonim. Ringkasan masalahmu tanpa nama dan kontak dapat dibaca pendamping Selaras agar bisa membantu, dan isi percakapan terhapus otomatis dalam 24 jam.</div>
      </div>
    </div>
  );
}
