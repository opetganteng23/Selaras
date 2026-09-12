import { useEffect, useRef, useState } from 'react';
import useChatStore from '../../store/chatStore';
import MessageBubble from './MessageBubble';
import QuickOptions from './QuickOptions';
import InputBar from './InputBar';
import Header from '../Layout/Header';
import TypingIndicator from '../UI/TypingIndicator';
import ConsentModal from '../Handoff/ConsentModal';
import CaseSummary from '../Handoff/CaseSummary';
import { submitCase } from '../../services/api';

const HANDOFF_TRIGGER = 'Hubungi pendamping';

export default function ChatWindow() {
  const {
    sessionId,
    messages,
    isStreaming,
    streamingContent,
    quickOptions,
    riskLevel,
    error,
    sendMessage,
    initSession,
  } = useChatStore();

  const [showConsent, setShowConsent] = useState(false);
  const [caseResult, setCaseResult] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    initSession();
  }, [initSession]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, streamingContent]);

  const handleOptionSelect = (option) => {
    if (option.toLowerCase().includes(HANDOFF_TRIGGER.toLowerCase())) {
      setShowConsent(true);
      return;
    }
    sendMessage(option);
  };

  const handleConsentConfirm = async (summary) => {
    setSubmitting(true);
    try {
      const result = await submitCase(sessionId, summary);
      setCaseResult(result);
      setShowConsent(false);
    } catch (err) {
      setCaseResult({ ticketNumber: '-', message: err.message });
      setShowConsent(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="chat-shell">
      <Header riskLevel={riskLevel} />

      <div className="chat-body">
        <div className="chat-thread">
          {messages.length === 0 && (
            <div className="thread-msg bot">
              Halo, kamu berada di ruang yang aman. Aku di sini untuk mendengarkan, bukan untuk
              menghakimi. Ceritakan saja apa yang sedang kamu alami, sesantai yang kamu mau.
            </div>
          )}
          {messages.map((msg, i) => (
            <MessageBubble key={i} message={msg} />
          ))}
          {isStreaming && streamingContent && (
            <MessageBubble message={{ role: 'assistant', content: streamingContent, streaming: true }} />
          )}
          {isStreaming && !streamingContent && <TypingIndicator />}
          {error && <p style={{ color: 'var(--risk-crisis)', fontSize: 13 }}>{error}</p>}

          {quickOptions.length > 0 && !isStreaming && (
            <QuickOptions options={quickOptions} onSelect={handleOptionSelect} />
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <InputBar onSend={sendMessage} disabled={isStreaming} />

      {showConsent && (
        <ConsentModal
          onConfirm={handleConsentConfirm}
          onCancel={() => setShowConsent(false)}
          loading={submitting}
        />
      )}

      {caseResult && (
        <CaseSummary
          ticketNumber={caseResult.ticketNumber}
          message={caseResult.message}
          onClose={() => setCaseResult(null)}
        />
      )}
    </div>
  );
}
