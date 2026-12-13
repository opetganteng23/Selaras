// Reads text aloud with the device's own voice (Web Speech API).
// Nothing is sent to our server. Volume follows the device, so the panel
// reminds users to wear earphones in public places.

export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

function pickVoice() {
  const voices = window.speechSynthesis.getVoices() || [];
  return (
    voices.find((v) => v.lang === 'id-ID') ||
    voices.find((v) => v.lang?.toLowerCase().startsWith('id')) ||
    null
  );
}

export function speak(text, { onEnd } = {}) {
  if (!canSpeak() || !text) return;
  stopSpeaking();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'id-ID';
  const voice = pickVoice();
  if (voice) u.voice = voice;
  u.rate = 1;
  if (onEnd) {
    u.onend = onEnd;
    u.onerror = onEnd;
  }
  window.speechSynthesis.speak(u);
}

export function stopSpeaking() {
  if (canSpeak()) window.speechSynthesis.cancel();
}
