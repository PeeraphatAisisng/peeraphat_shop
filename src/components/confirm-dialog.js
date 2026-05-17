/**
 * Lightweight confirm modal — returns Promise<boolean>
 * @param {{ title: string; message: string; confirmLabel?: string; cancelLabel?: string; danger?: boolean }} options
 */
export function confirmDialog(options) {
  const {
    title,
    message,
    confirmLabel = 'ยืนยัน',
    cancelLabel = 'ยกเลิก',
    danger = false,
  } = options;

  return new Promise(resolve => {
    const backdrop = document.createElement('div');
    backdrop.className = 'confirm-dialog-backdrop';
    backdrop.setAttribute('role', 'presentation');

    const panel = document.createElement('div');
    panel.className = 'confirm-dialog';
    panel.setAttribute('role', 'alertdialog');
    panel.setAttribute('aria-modal', 'true');
    panel.setAttribute('aria-labelledby', 'confirm-dialog-title');
    panel.innerHTML = `
      <h3 id="confirm-dialog-title">${title}</h3>
      <p class="confirm-dialog-message">${message}</p>
      <div class="confirm-dialog-actions">
        <button type="button" class="ghost" data-confirm-cancel>${cancelLabel}</button>
        <button type="button" class="${danger ? 'btn-danger' : 'btn-yellow'}" data-confirm-ok>${confirmLabel}</button>
      </div>
    `;

    backdrop.appendChild(panel);
    document.body.appendChild(backdrop);
    document.body.classList.add('modal-open');

    const close = value => {
      backdrop.remove();
      document.body.classList.remove('modal-open');
      resolve(value);
    };

    panel.querySelector('[data-confirm-cancel]')?.addEventListener('click', () => close(false));
    panel.querySelector('[data-confirm-ok]')?.addEventListener('click', () => close(true));
    backdrop.addEventListener('click', e => {
      if (e.target === backdrop) close(false);
    });

    const onKey = e => {
      if (e.key === 'Escape') {
        document.removeEventListener('keydown', onKey);
        close(false);
      }
    };
    document.addEventListener('keydown', onKey);
    panel.querySelector('[data-confirm-ok]')?.focus();
  });
}
