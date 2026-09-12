import { useRef } from 'react';

export default function OtpBoxes({ value, onChange }) {
  const inputsRef = useRef([]);
  const digits = value.split('');

  const handleInput = (index, raw) => {
    const digit = raw.replace(/[^0-9]/g, '').slice(-1);
    const next = value.split('');
    next[index] = digit || '';
    const joined = next.join('').slice(0, 6);
    onChange(joined);
    if (digit && inputsRef.current[index + 1]) {
      inputsRef.current[index + 1].focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !digits[index] && inputsRef.current[index - 1]) {
      inputsRef.current[index - 1].focus();
    }
  };

  const handlePaste = (e) => {
    const pasted = e.clipboardData.getData('text').replace(/[^0-9]/g, '').slice(0, 6);
    if (pasted) {
      e.preventDefault();
      onChange(pasted.padEnd(value.length, ''));
    }
  };

  return (
    <div className="otp-boxes">
      {Array.from({ length: 6 }).map((_, i) => (
        <input
          key={i}
          ref={(el) => (inputsRef.current[i] = el)}
          maxLength={1}
          inputMode="numeric"
          type="text"
          value={digits[i] || ''}
          onChange={(e) => handleInput(i, e.target.value)}
          onKeyDown={(e) => handleKeyDown(i, e)}
          onPaste={handlePaste}
        />
      ))}
    </div>
  );
}
