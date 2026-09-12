export default function TypingIndicator() {
  return (
    <div className="thread-msg bot" style={{ display: 'flex', gap: 5, alignItems: 'center', width: 'fit-content' }}>
      <span className="typing-dot" style={{ animationDelay: '0s' }} />
      <span className="typing-dot" style={{ animationDelay: '0.15s' }} />
      <span className="typing-dot" style={{ animationDelay: '0.3s' }} />
    </div>
  );
}
