export function quickExit() {
  try {
    localStorage.clear();
    sessionStorage.clear();
  } catch {
    // abaikan jika storage tidak tersedia
  }
  window.location.replace('https://www.google.com/search?q=cuaca+hari+ini');
}
