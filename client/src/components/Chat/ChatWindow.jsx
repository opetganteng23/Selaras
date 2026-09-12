import { useEffect, useRef, useState } from 'react';
import useChatStore from '../../store/chatStore';
import MessageBubble from './MessageBubble';
import QuickOptions from './QuickOptions';
import InputBar from './InputBar';
import Header from '../Layout/Header';
import RiskBadge from '../UI/RiskBadge';
import TypingIndicator from '../UI/TypingIndicator';
import ConsentModal from '../Handoff/ConsentModal';
import CaseSummary from '../Handoff/CaseSummary';
import { submitCase } from '../../services/api';
import { theme } from '../../styles/theme';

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
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', maxWidth: 680, margin: '0 auto', background: theme.background }}>
      <Header />

      <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', gap: 8 }}>
        <RiskBadge level={riskLevel} />
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {messages.length === 0 && (
          <div style={{ background: theme.surface, borderRadius: 12, padding: 16, fontSize: 14, color: theme.textMuted, lineHeight: 1.6 }}>
            <strong>Halo, saya di sini untuk membantu.</strong>
            <br />
            Ceritakan apa yang sedang terjadi. Semua yang kamu ceritakan bersifat rahasia. Kamu tidak sendirian.
          </div>
        )}
        {messages.map((msg, i) => (
          <MessageBubble key={i} message={msg} />
        ))}
        {isStreaming && streamingContent && (
          <MessageBubble message={{ role: 'assistant', content: streamingContent, streaming: true }} />
        )}
        {isStreaming && !streamingContent && <TypingIndicator />}
        {error && (
          <div style={{ color: '#991b1b', fontSize: 13, padding: '6px 4px' }}>{error}</div>
        )}
        <div ref={bottomRef} />
      </div>

      {quickOptions.length > 0 && !isStreaming && (
        <QuickOptions options={quickOptions} onSelect={handleOptionSelect} />
      )}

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
