import { getCustomer, isCustomerLoggedIn, logoutCustomer } from '../state/customer-auth.js';
import { getBalance } from '../state/wallet.js';
import { currency } from '../utils/currency.js';
import { icon } from './icons.js';

export function renderHeaderAuth() {
  const slot = document.querySelector('[data-auth-slot]');
  if (!slot) return;

  if (isCustomerLoggedIn()) {
    const user = getCustomer();
    const balance = getBalance(user?.id);
    slot.innerHTML = `
      <a href="/wallet" class="auth-credit" data-link title="เติมเงิน">${currency(balance)}</a>
      <span class="auth-user">@${user?.username ?? 'สมาชิก'}</span>
      <button type="button" class="btn-text" data-customer-logout>${icon('logOut', 'icon-sm')} ออก</button>
    `;
    slot.querySelector('[data-customer-logout]')?.addEventListener('click', () => {
      logoutCustomer();
      window.dispatchEvent(new Event('customer-auth-change'));
      renderHeaderAuth();
    });
    return;
  }

  slot.innerHTML = `<a href="/login" class="btn-login-header" data-link>เข้าสู่ระบบ</a>`;
}
