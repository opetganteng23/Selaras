import { useEffect, useRef } from 'react';
import useA11yStore from '../../store/a11yStore';
import { quickExit } from '../../utils/quickExit';
import { stopSpeaking } from '../../utils/speech';
import { announce } from '../../utils/announce';
import A11yPanel from './A11yPanel';

const SIZE_CLASSES = { besar: 'a11y-text-lg', 'sangat-besar': 'a11y-text-xl' };

// Applies accessibility preferences to the whole page, provides
// keyboard shortcuts, and draws the privacy screen.
export default function A11yProvider() {
  const {
    textSize, highContrast, reduceMotion, privacyScreen, readAloud, panelOpen,
    setPref, togglePref, openPanel,
  } = useA11yStore();
  const escTimes = useRef([]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.remove('a11y-text-lg', 'a11y-text-xl');
    if (SIZE_CLASSES[textSize]) root.classList.add(SIZE_CLASSES[textSize]);
    root.classList.toggle('a11y-contrast', highContrast);
    root.classList.toggle('a11y-reduce-motion', reduceMotion);
    root.classList.toggle('a11y-privacy', privacyScreen);
  }, [textSize, highContrast, reduceMotion, privacyScreen]);

  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    announce(privacyScreen
      ? 'Layar privat aktif. Layar gelap, suara pembaca layar tetap berjalan.'
      : 'Layar privat mati.');
  }, [privacyScreen]);

  useEffect(() => {
    if (!readAloud) stopSpeaking();
  }, [readAloud]);

  useEffect(() => {
    const onKey = (e) => {
      // Tekan Esc tiga kali cepat untuk keluar cepat (halaman publik saja).
      if (e.key === 'Escape' && !window.location.pathname.startsWith('/admin')) {
        const now = Date.now();
        escTimes.current = [...escTimes.current.filter((t) => now - t < 1500), now];
        if (escTimes.current.length >= 3) quickExit();
        return;
      }
      if (e.altKey && e.shiftKey && !e.ctrlKey && !e.metaKey) {
        const k = e.key.toLowerCase();
        if (k === 'l' || e.code === 'KeyL') {
          e.preventDefault();
          togglePref('privacyScreen');
        } else if (k === 'a' || e.code === 'KeyA') {
          e.preventDefault();
          openPanel();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [togglePref, openPanel]);

  return (
    <>
      {privacyScreen && (
        <>
          <div className="privacy-screen" aria-hidden="true" />
          <button
            type="button"
            className="privacy-off"
            onClick={() => setPref('privacyScreen', false)}
          >
            Matikan layar privat
          </button>
        </>
      )}
      {panelOpen && <A11yPanel />}
    </>
  );
}
