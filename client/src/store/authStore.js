import { create } from 'zustand';

const useAuthStore = create((set, get) => ({
  accessToken: null,
  user: null,
  isReady: false,

  setSession: (accessToken, user) => set({ accessToken, user }),

  clearSession: () => set({ accessToken: null, user: null }),

  bootstrap: async () => {
    try {
      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        credentials: 'include',
      });
      if (res.ok) {
        const data = await res.json();
        set({ accessToken: data.accessToken, user: data.user, isReady: true });
      } else {
        set({ isReady: true });
      }
    } catch {
      set({ isReady: true });
    }
  },

  logout: async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    } catch {
      // abaikan
    }
    set({ accessToken: null, user: null });
  },
}));

export default useAuthStore;
