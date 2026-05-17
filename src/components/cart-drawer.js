import { isCustomerLoggedIn } from '../state/customer-auth.js';
import { fetchProducts } from '../api/products.js';
import { loginUrl } from '../utils/customer-guard.js';
import { currency } from '../utils/currency.js';
import { calculateOrderTotals } from '../utils/pricing.js';

const SHIPPING_FEE = 25;

export function initCartDrawer(root, cart, { navigate }) {
  const drawer = root.querySelector('[data-cart-drawer]');
  const overlay = root.querySelector('[data-overlay]');
  const list = root.querySelector('[data-cart-items]');
  const subtotalEl = root.querySelector('[data-cart-subtotal]');
  const savingsEl = root.querySelector('[data-cart-savings]');
  const totalEl = root.querySelector('[data-cart-total]');
  const badge = root.querySelector('[data-cart-badge]');

  let productsCache = [];

  async function ensureProducts() {
    if (!productsCache.length) productsCache = await fetchProducts();
    return productsCache;
  }

  async function render() {
    const products = await ensureProducts();
    const lines = cart.resolve(products);
    const totals = calculateOrderTotals(lines, '', SHIPPING_FEE);
    const count = cart.getCount();

    badge.textContent = String(count);
    subtotalEl.textContent = currency(totals.subtotalBeforePromo);
    if (savingsEl) {
      if (totals.catalogSavings > 0) {
        savingsEl.textContent = `ประหยัด ${currency(totals.catalogSavings)}`;
        savingsEl.classList.remove('is-hidden');
      } else {
        savingsEl.textContent = '';
        savingsEl.classList.add('is-hidden');
      }
    }
    totalEl.textContent = currency(totals.total);

    if (!lines.length) {
      list.innerHTML = '<p class="empty-state">ตะกร้าว่าง</p>';
      return;
    }

    list.innerHTML = lines
      .map(
        line => `
      <div class="cart-item" data-cart-line="${line.id}">
        <div>
          <strong>${line.title}</strong>
          <p>${line.categoryLabel} · x${line.qty} · ${currency(line.unitPrice)}</p>
        </div>
        <div class="cart-item-actions">
          <button type="button" data-drawer-minus="${line.id}">−</button>
          <button type="button" data-drawer-plus="${line.id}">+</button>
          <span>${currency(line.lineTotal)}</span>
        </div>
      </div>`
      )
      .join('');

    list.querySelectorAll('[data-drawer-minus]').forEach(btn => {
      btn.addEventListener('click', () => {
        const entry = cart.find(btn.dataset.drawerMinus);
        if (entry) cart.setQty(btn.dataset.drawerMinus, entry.qty - 1);
      });
    });
    list.querySelectorAll('[data-drawer-plus]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.dataset.drawerPlus;
        const entry = cart.find(id);
        const product = products.find(p => p.id === id);
        if (entry && product) cart.setQty(id, Math.min(product.stock, entry.qty + 1));
      });
    });
  }

  function open() {
    drawer.classList.add('is-open');
    overlay.classList.add('is-visible');
    render();
  }

  function close() {
    drawer.classList.remove('is-open');
    overlay.classList.remove('is-visible');
  }

  root.querySelectorAll('[data-open-cart]').forEach(btn => btn.addEventListener('click', open));
  root.querySelectorAll('[data-close-cart]').forEach(btn => btn.addEventListener('click', close));
  overlay?.addEventListener('click', close);

  root.querySelector('[data-cart-checkout]')?.addEventListener('click', e => {
    e.preventDefault();
    close();
    if (!isCustomerLoggedIn()) {
      navigate(loginUrl('/checkout'));
      return;
    }
    navigate('/checkout');
  });

  cart.subscribe(() => render());
  render();

  return { open, close, render };
}
