import logoMark from '../../assets/logo-mark.png';

// Visual only: the chat announces "sedang mengetik" through its own live region.
export default function TypingIndicator() {
  return (
    <div className="msg-row bot" aria-hidden="true">
      <div className="msg-avatar"><img src={logoMark} alt="" /></div>
      <div className="thread-msg bot" style={{ display: 'flex', gap: 5, alignItems: 'center', width: 'fit-content' }}>
        <span className="typing-dot" style={{ animationDelay: '0s' }} />
        <span className="typing-dot" style={{ animationDelay: '0.15s' }} />
        <span className="typing-dot" style={{ animationDelay: '0.3s' }} />
      </div>
    </div>
  );
}
