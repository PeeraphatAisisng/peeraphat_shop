import { getActivePromoBanner } from '../utils/pricing.js';

export function renderPromoBanner() {
  const existing = document.querySelector('[data-promo-banner]');
  const banner = getActivePromoBanner();
  if (!banner) {
    existing?.remove();
    return;
  }

  const html = `
    <div class="promo-banner" data-promo-banner role="status">
      <span class="promo-banner-icon">⚡</span>
      <span>${banner.text}</span>
    </div>`;

  if (existing) {
    existing.outerHTML = html;
    return;
  }

  const header = document.querySelector('.site-header');
  header?.insertAdjacentHTML('afterend', html);
}
