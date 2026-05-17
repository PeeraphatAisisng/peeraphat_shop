let host;

function ensureHost() {
  if (!host) {
    host = document.createElement('div');
    host.className = 'toast-host';
    host.setAttribute('aria-live', 'polite');
    document.body.appendChild(host);
  }
  return host;
}

/** @param {'ok'|'error'|'info'} [variant] */
export function showToast(message, variant = 'info', ms = 3200) {
  const root = ensureHost();
  const el = document.createElement('div');
  el.className = `toast toast--${variant}`;
  el.textContent = message;
  root.appendChild(el);
  requestAnimationFrame(() => el.classList.add('is-visible'));
  window.setTimeout(() => {
    el.classList.remove('is-visible');
    window.setTimeout(() => el.remove(), 300);
  }, ms);
}
