import { authMockup } from '../data/product-mockups.js';
import { LOGO_ALT, LOGO_SRC, SITE_TAGLINE } from '../config/brand.js';
import { icon } from './icons.js';

/**
 * @param {{ title: string; lead: string; formId: string; fieldsHtml: string; submitLabel: string; footerHtml: string; noteHtml?: string }} opts
 */
export function authPageShell(opts) {
  return `
    <section class="auth-page reveal">
      <div class="auth-shell">
        <aside class="auth-brand">
          <img class="auth-brand-bg" src="${authMockup}" alt="" loading="lazy" decoding="async" />
          <div class="auth-brand-scrim" aria-hidden="true"></div>
          <div class="auth-brand-content">
            <div class="auth-brand-top">
              <img class="auth-brand-logo-img" src="${LOGO_SRC}" alt="${LOGO_ALT}" width="180" height="50" decoding="async" />
            </div>
            <div class="auth-brand-copy">
              <p class="auth-brand-tag">${SITE_TAGLINE}</p>
              <h2>ซื้อ Game Pass<br />ส่งไว ปลอดภัย</h2>
              <ul class="auth-brand-list">
                <li>${icon('zap', 'icon-sm')} ส่งภายใน 5 นาที</li>
                <li>${icon('shield', 'icon-sm')} ระบบติดตามออเดอร์</li>
                <li>${icon('package', 'icon-sm')} สต็อกอัปเดตทุกวัน</li>
              </ul>
            </div>
            <p class="auth-brand-foot">สมาชิกใช้ซื้อของและดูสถานะได้ทันที</p>
          </div>
        </aside>

        <div class="auth-panel">
          <div class="auth-card">
            <header class="auth-card-head">
              <span class="auth-card-icon">${icon('user', 'icon-auth')}</span>
              <h1>${opts.title}</h1>
              <p>${opts.lead}</p>
            </header>

            <form class="auth-form" id="${opts.formId}" data-${opts.formId}>
              ${opts.fieldsHtml}
              <p class="auth-error is-hidden" data-auth-error></p>
              <button type="submit" class="btn-yellow auth-submit full">${opts.submitLabel}</button>
            </form>

            ${opts.footerHtml}
            ${opts.noteHtml ?? ''}
          </div>
        </div>
      </div>
    </section>
  `;
}

export function authField(id, label, inputAttrs, optional = false) {
  const opt = optional ? ' <span class="auth-optional">ไม่บังคับ</span>' : '';
  return `
    <div class="auth-field">
      <label for="${id}">${label}${opt}</label>
      <input id="${id}" class="auth-input" ${inputAttrs} />
    </div>
  `;
}
