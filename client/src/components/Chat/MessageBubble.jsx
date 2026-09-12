import { theme } from '../../styles/theme';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div style={{ display: 'flex', justifyContent: isUser ? 'flex-end' : 'flex-start' }}>
      <div
        style={{
          maxWidth: '80%',
          background: isUser ? theme.primary : theme.surface,
          color: isUser ? '#ffffff' : theme.text,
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
