import { useState } from 'react';
import logoMark from '../../assets/logo-mark.png';
import { AI_NAME } from '../../config/brand';
import { canSpeak, speak, stopSpeaking } from '../../utils/speech';

export default function MessageBubble({ message }) {
  const isUser = message.role === 'user';
  const [speaking, setSpeaking] = useState(false);
  const showListen = !isUser && !message.streaming && canSpeak();

  const toggleListen = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    setSpeaking(true);
    speak(message.content, { onEnd: () => setSpeaking(false) });
  };

  return (
    <div
      className={`msg-row ${isUser ? 'user' : 'bot'}`}
      aria-hidden={message.streaming ? 'true' : undefined}
    >
      {!isUser && <div className="msg-avatar"><img src={logoMark} alt="" /></div>}
      <div className="msg-col">
        <div className={`thread-msg ${isUser ? 'user' : 'bot'}`}>
          <span className="sr-only">{isUser ? 'Kamu: ' : `${AI_NAME}: `}</span>
          {message.content}
          {message.streaming && <span className="caret" />}
        </div>
        {showListen && (
          <button type="button" className="listen-btn" onClick={toggleListen} aria-pressed={speaking}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor" />
              {!speaking && <path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />}
            </svg>
            {speaking ? 'Berhenti' : 'Dengarkan'}
          </button>
        )}
      </div>
    </div>
  );
}
