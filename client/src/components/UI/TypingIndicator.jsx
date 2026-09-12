export default function TypingIndicator() {
  return (
    <div
      style={{
        display: 'flex',
        gap: 4,
        alignItems: 'center',
        padding: '10px 14px',
        background: '#f3f4f6',
        borderRadius: 14,
        width: 'fit-content',
      }}
    >
      <span className="typing-dot" style={dotStyle(0)} />
      <span className="typing-dot" style={dotStyle(0.15)} />
      <span className="typing-dot" style={dotStyle(0.3)} />
    </div>
  );
}

function dotStyle(delay) {
  return {
    width: 6,
    height: 6,
    borderRadius: '50%',
    background: '#9ca3af',
    animation: `blink 1.2s infinite ${delay}s`,
  };
}
