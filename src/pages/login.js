import { loginCustomer } from '../state/customer-auth.js';
import { authPageShell, authField } from '../components/auth-layout.js';
import { showToast } from '../components/toast.js';
import { rateLimit, rateLimitMessage } from '../lib/rate-limit.js';
import { getLoginReturnPath } from '../utils/customer-guard.js';

export function renderLogin(outlet, { navigate }) {
  const returnPath = getLoginReturnPath('/');
  outlet.innerHTML = authPageShell({
    title: 'เข้าสู่ระบบ',
    lead: 'ใช้ username หรืออีเมลที่สมัครไว้',
    formId: 'login-form',
    fieldsHtml: `
      ${authField('login-id', 'Username หรืออีเมล', 'name="login" required autocomplete="username" placeholder="username หรือ you@email.com"')}
      ${authField('login-password', 'รหัสผ่าน', 'name="password" type="password" required autocomplete="current-password" placeholder="••••••••"')}
    `,
    submitLabel: 'เข้าสู่ระบบ',
    footerHtml: `
      <p class="auth-switch">
        ยังไม่มีบัญชี?
        <a href="/register?next=${encodeURIComponent(returnPath)}" data-link>สมัครสมาชิก</a>
      </p>
    `,
  });

  const form = outlet.querySelector('[data-login-form]');
  const errorEl = outlet.querySelector('[data-auth-error]');

  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const limited = rateLimit('auth:login', { max: 10, windowMs: 60_000 });
    if (!limited.ok) {
      showToast(rateLimitMessage(limited.retryAfterMs), 'error');
      return;
    }
    const data = new FormData(form);
    const result = await loginCustomer(
      data.get('login')?.toString() ?? '',
      data.get('password')?.toString() ?? ''
    );
    if (result.ok) {
      window.dispatchEvent(new Event('customer-auth-change'));
      navigate(returnPath);
    } else {
      errorEl.textContent = result.error;
      errorEl.classList.remove('is-hidden');
      form.classList.add('shake');
      window.setTimeout(() => form.classList.remove('shake'), 450);
    }
  });
}
