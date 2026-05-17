import { registerCustomer } from '../state/customer-auth.js';
import { authPageShell, authField } from '../components/auth-layout.js';
import { getLoginReturnPath } from '../utils/customer-guard.js';

export function renderRegister(outlet, { navigate }) {
  const returnPath = getLoginReturnPath('/');
  outlet.innerHTML = authPageShell({
    title: 'สมัครสมาชิก',
    lead: 'สร้างบัญชีด้วย username สำหรับเข้าใช้เว็บ',
    formId: 'register-form',
    fieldsHtml: `
      ${authField('reg-username', 'Username', 'name="username" required autocomplete="username" placeholder="เช่น mika_shop" pattern="[a-zA-Z0-9_]{3,20}" minlength="3" maxlength="20"')}
      ${authField('reg-email', 'อีเมล', 'name="email" type="email" required autocomplete="email" placeholder="you@email.com"')}
      ${authField('reg-password', 'รหัสผ่าน', 'name="password" type="password" required minlength="6" autocomplete="new-password" placeholder="อย่างน้อย 6 ตัว"')}
      ${authField('reg-birthday', 'วันเกิด', 'name="birthday" type="date" required')}
      ${authField('reg-phone', 'เบอร์โทร', 'name="phone" type="tel" autocomplete="tel" placeholder="08xxxxxxxx"', true)}
    `,
    submitLabel: 'สมัครสมาชิก',
    footerHtml: `
      <p class="auth-switch">
        มีบัญชีแล้ว?
        <a href="/login?next=${encodeURIComponent(returnPath)}" data-link>เข้าสู่ระบบ</a>
      </p>
    `,
    noteHtml: '<p class="auth-note">Username ใช้ login เว็บ · อีเมลใช้ติดต่อ/กู้บัญชี · ข้อมูล demo ในเครื่อง</p>',
  });

  const form = outlet.querySelector('[data-register-form]');
  const errorEl = outlet.querySelector('[data-auth-error]');

  form?.addEventListener('submit', async e => {
    e.preventDefault();
    const data = new FormData(form);
    const result = await registerCustomer({
      username: data.get('username')?.toString() ?? '',
      email: data.get('email')?.toString() ?? '',
      password: data.get('password')?.toString() ?? '',
      birthday: data.get('birthday')?.toString() ?? '',
      phone: data.get('phone')?.toString() ?? '',
    });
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
