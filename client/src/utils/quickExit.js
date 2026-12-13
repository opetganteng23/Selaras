import { stopSpeaking } from './speech';

// Leaves the site at once: stops any voice, wipes local traces,
// and replaces this page in history with a neutral one.
export function quickExit() {
  stopSpeaking();
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // abaikan jika storage tidak tersedia
  }
  document.title = 'Cuaca hari ini';
  window.location.replace('https://www.google.com/search?q=cuaca+hari+ini');
}
