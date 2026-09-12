export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`thread-msg ${isUser ? 'user' : 'bot'}`}>
      {message.content}
      {message.streaming && <span style={{ opacity: 0.5 }}>|</span>}
    </div>
  );
}
