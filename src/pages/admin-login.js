import { login } from '../state/auth.js';
import { icon } from '../components/icons.js';

export function renderAdminLogin(outlet, { onSuccess }) {
  outlet.innerHTML = `
    <section class="admin-login reveal">
      <div class="admin-login-card">
        <div class="admin-login-head">
          ${icon('lock', 'icon-lg')}
          <h1>เข้าสู่ระบบแอดมิน</h1>
          <p>เฉพาะบัญชีที่ได้รับสิทธิ์เท่านั้น</p>
        </div>
        <form class="admin-login-form" data-admin-login-form>
          <label>
            <span>ชื่อผู้ใช้</span>
            <input name="username" autocomplete="username" required placeholder="admin" />
          </label>
          <label>
            <span>รหัสผ่าน</span>
            <input name="password" type="password" autocomplete="current-password" required />
          </label>
          <p class="login-error is-hidden" data-login-error>ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง</p>
          <button type="submit" class="btn-yellow full">เข้าสู่ระบบ</button>
        </form>
        <a href="/" class="admin-login-back" data-link>${icon('chevronRight', 'icon-sm icon-flip')} กลับหน้าร้าน</a>
      </div>
    </section>
  `;

  const form = outlet.querySelector('[data-admin-login-form]');
  const errorEl = outlet.querySelector('[data-login-error]');

  form?.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(form);
    const username = data.get('username')?.toString() ?? '';
    const password = data.get('password')?.toString() ?? '';
    if (login(username, password)) {
      errorEl?.classList.add('is-hidden');
      onSuccess?.();
    } else {
      errorEl?.classList.remove('is-hidden');
      form.classList.add('shake');
      window.setTimeout(() => form.classList.remove('shake'), 450);
    }
  });
}
