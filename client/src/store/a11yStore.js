import { create } from 'zustand';

// Accessibility and privacy preferences.
// By default they live in sessionStorage, so nothing stays on a shared device
// after the tab is closed. The user can opt in to remembering them
// (localStorage) from the accessibility panel.
const KEY = 'selaras-a11y';

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

const DEFAULTS = {
  textSize: 'normal', // normal | besar | sangat-besar
  highContrast: false,
  reduceMotion: false,
  privacyScreen: false,
  readAloud: false,
  remember: false,
};

function load() {
  try {
    const raw = localStorage.getItem(KEY) || sessionStorage.getItem(KEY);
    if (raw) return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    // storage tidak tersedia
  }
  return { ...DEFAULTS, reduceMotion: prefersReducedMotion() };
}

function save(state) {
  const data = {};
  Object.keys(DEFAULTS).forEach((k) => { data[k] = state[k]; });
  // Layar privat selalu mulai mati saat halaman dibuka lagi.
  data.privacyScreen = false;
  try {
    if (state.remember) {
      localStorage.setItem(KEY, JSON.stringify(data));
      sessionStorage.removeItem(KEY);
    } else {
      sessionStorage.setItem(KEY, JSON.stringify(data));
      localStorage.removeItem(KEY);
    }
  } catch {
    // abaikan
  }
}

const initial = load();
initial.privacyScreen = false;

const useA11yStore = create((set, get) => ({
  ...initial,
  panelOpen: false,
  setPref: (key, value) => {
    set({ [key]: value });
    save(get());
  },
  togglePref: (key) => get().setPref(key, !get()[key]),
  openPanel: () => set({ panelOpen: true }),
  closePanel: () => set({ panelOpen: false }),
}));

export default useA11yStore;
