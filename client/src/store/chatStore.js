import { create } from 'zustand';

const useChatStore = create((set, get) => ({
  sessionId: null,
  messages: [],
  currentDepth: 1,
  riskLevel: null,
  kbgoTypes: [],
  isStreaming: false,
  quickOptions: [],
  streamingContent: '',
  error: null,

  initSession: async () => {
    const res = await fetch('/api/chat/session', { method: 'POST' });
    const data = await res.json();
    set({ sessionId: data.sessionId });
    return data.sessionId;
  },

  sendMessage: async (text) => {
    const { sessionId, currentDepth } = get();
    const sid = sessionId || (await get().initSession());

    set((state) => ({
      messages: [...state.messages, { role: 'user', content: text }],
      isStreaming: true,
      streamingContent: '',
      quickOptions: [],
      error: null,
    }));

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: text, sessionId: sid, depth: currentDepth }),
      });

      if (!res.ok) {
        throw new Error('Gagal menghubungi server');
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        const lines = decoder.decode(value).split('\n\n');
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          try {
            const data = JSON.parse(line.slice(6));
            if (data.type === 'token') {
              fullContent += data.content;
              set({ streamingContent: fullContent });
            } else if (data.type === 'meta') {
              set({
                riskLevel: data.riskLevel || null,
                kbgoTypes: data.kbgoTypes || [],
                currentDepth: data.suggestedDepth || currentDepth,
                quickOptions: data.options || [],
              });
            } else if (data.type === 'done') {
              set((state) => ({
                messages: [...state.messages, { role: 'assistant', content: fullContent }],
                isStreaming: false,
                streamingContent: '',
              }));
            }
          } catch {
            // abaikan baris yang tidak valid
          }
        }
      }
    } catch (err) {
      set({
        isStreaming: false,
        streamingContent: '',
        error: 'Terjadi kesalahan. Silakan coba lagi.',
      });
    }
  },

  clearSession: async () => {
    const { sessionId } = get();
    if (sessionId) {
      await fetch(`/api/chat/session/${sessionId}`, { method: 'DELETE' });
    }
    set({
      sessionId: null,
      messages: [],
      riskLevel: null,
      kbgoTypes: [],
      currentDepth: 1,
      quickOptions: [],
      error: null,
    });
  },
}));

export default useChatStore;
