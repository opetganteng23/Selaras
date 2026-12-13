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
import BgBlobs from '../UI/BgBlobs';
import logoMark from '../../assets/logo-mark.png';
import { AI_NAME } from '../../config/brand';
import useA11yStore from '../../store/a11yStore';
import { speak } from '../../utils/speech';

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
  const [liveText, setLiveText] = useState('');
  const readAloud = useA11yStore((st) => st.readAloud);
  const reduceMotion = useA11yStore((st) => st.reduceMotion);
  const lastAnnounced = useRef(0);

  useEffect(() => {
    initSession();
  }, [initSession]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'end' });
  }, [messages, streamingContent, reduceMotion]);

  // Screen readers hear one calm announcement per reply instead of every
  // streamed word: "sedang mengetik" first, then the full reply once done.
  useEffect(() => {
    if (isStreaming) setLiveText(`${AI_NAME} sedang mengetik.`);
  }, [isStreaming]);

  useEffect(() => {
    if (messages.length <= lastAnnounced.current) return;
    lastAnnounced.current = messages.length;
    const last = messages[messages.length - 1];
    if (last?.role !== 'assistant') return;
    setLiveText(`${AI_NAME}: ${last.content}`);
    if (readAloud) speak(last.content);
  }, [messages, readAloud]);

  useEffect(() => {
    if (quickOptions.length > 0 && !isStreaming) {
      const t = setTimeout(() => {
        setLiveText((prev) => `${prev} Ada ${quickOptions.length} pilihan balasan cepat di bawah pesan.`);
      }, 400);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [quickOptions, isStreaming]);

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
      <a
        href="#chat-message"
        className="skip-link"
        onClick={(e) => { e.preventDefault(); document.getElementById('chat-message')?.focus(); }}
      >Lewati ke kolom cerita</a>
      <BgBlobs />
      <Header riskLevel={riskLevel} />

      <main className="chat-body" id="main">
        <h1 className="sr-only">Percakapan dengan {AI_NAME}</h1>
        <div className="sr-only" aria-live="polite" aria-atomic="true">{liveText}</div>
        <div className="chat-thread" role="region" aria-label="Riwayat percakapan">
          {messages.length === 0 && (
            <>
              <div className="chat-intro">
                <img src={logoMark} alt="" />
                <h2>Halo, aku {AI_NAME}</h2>
                <p>Pendamping awal yang siap mendengarkan, kapan pun kamu siap.</p>
              </div>
              <div className="msg-row bot">
                <div className="msg-avatar"><img src={logoMark} alt="" /></div>
                <div className="thread-msg bot">
                  Kamu berada di ruang yang aman. Aku di sini untuk mendengarkan, bukan untuk
                  menghakimi. Ceritakan saja apa yang sedang kamu alami, sesantai yang kamu mau.
                </div>
              </div>
            </>
          )}
          {messages.map((msg, i) => (
            <MessageBubble key={i} message={msg} />
          ))}
          {isStreaming && streamingContent && (
            <MessageBubble message={{ role: 'assistant', content: streamingContent, streaming: true }} />
          )}
          {isStreaming && !streamingContent && <TypingIndicator />}
          {error && <p role="alert" style={{ color: 'var(--risk-crisis)', fontSize: 13 }}>{error}</p>}

          {quickOptions.length > 0 && !isStreaming && (
            <QuickOptions options={quickOptions} onSelect={handleOptionSelect} />
          )}
          <div ref={bottomRef} />
        </div>
      </main>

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
