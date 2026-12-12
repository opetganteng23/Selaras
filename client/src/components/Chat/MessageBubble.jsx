import logoMark from '../../assets/logo-mark.png';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  return (
    <div className={`msg-row ${isUser ? 'user' : 'bot'}`}>
      {!isUser && <div className="msg-avatar"><img src={logoMark} alt="" /></div>}
      <div className={`thread-msg ${isUser ? 'user' : 'bot'}`}>
        {message.content}
        {message.streaming && <span className="caret" />}
      </div>
    </div>
  );
}
