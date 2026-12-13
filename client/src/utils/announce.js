// Speaks a short message through the user's screen reader
// via a visually hidden live region.
let node = null;

function region() {
  if (node && document.body.contains(node)) return node;
  node = document.createElement('div');
  node.className = 'sr-only';
  node.setAttribute('aria-live', 'polite');
  node.setAttribute('aria-atomic', 'true');
  document.body.appendChild(node);
  return node;
}

export function announce(text) {
  const el = region();
  el.textContent = '';
  // Jeda singkat agar pesan yang sama tetap dibacakan ulang.
  setTimeout(() => { el.textContent = text; }, 60);
}
