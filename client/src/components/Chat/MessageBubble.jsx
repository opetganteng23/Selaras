export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div
        style={{
          maxWidth: '80%',
          background: isUser ? '#6d28d9' : '#f3f4f6',
          color: isUser ? '#ffffff' : '#111827',
          borderRadius: 14,
          padding: '10px 14px',
          fontSize: 14,
          lineHeight: 1.6,
          whiteSpace: 'pre-wrap',
        }}
      >
        {message.content}
        {message.streaming && <span style={{ opacity: 0.5 }}>|</span>}
      </div>
    </div>
  );
}
