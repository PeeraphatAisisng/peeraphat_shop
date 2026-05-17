import { createRouter } from '../router.js';
import { createCartStore } from '../state/cart.js';
import { createCheckoutStore } from '../state/checkout.js';
import { initCartDrawer } from '../components/cart-drawer.js';
import { bindPageIcons } from '../components/icons.js';
import { renderHeaderAuth } from '../components/header-auth.js';
import { renderPromoBanner } from '../components/promo-banner.js';
import { seedDemoCustomers } from '../state/customer-auth.js';
import { seedPromotions } from '../state/promotions.js';
import { renderHome } from '../pages/home.js';
import { renderProducts, setCatalogState } from '../pages/products.js';
import { renderProductDetail } from '../pages/product-detail.js';
import { renderCheckout } from '../pages/checkout.js';
import { renderWallet } from '../pages/wallet.js';
import { renderLogin } from '../pages/login.js';
import { renderRegister } from '../pages/register.js';
import { renderAdminGate } from '../pages/admin-gate.js';
import { initSentry, captureException } from '../monitoring/sentry.js';
import { SITE_NAME } from '../config/brand.js';

const cart = createCartStore();
const checkout = createCheckoutStore();
const shopOutlet = document.querySelector('[data-page-outlet]');
const adminOutlet = document.querySelector('[data-page-outlet-admin]');
const shopChrome = document.querySelector('[data-shop-chrome]');
const adminChrome = document.querySelector('[data-admin-chrome]');

let sliderCleanup = null;

const ctx = { cart, checkout, navigate: path => router.navigate(path) };

const router = createRouter([
  { path: '/', name: 'home', handler: async () => runPage(renderHome) },
  { path: '/products', name: 'products', handler: async () => runPage(renderProducts) },
  {
    path: '/product/:id',
    name: 'product',
    handler: async params => runPage((el, c) => renderProductDetail(el, params, c)),
  },
  { path: '/wallet', name: 'wallet', handler: async () => runPage(renderWallet) },
  { path: '/checkout', name: 'checkout', handler: async () => runPage(renderCheckout) },
  { path: '/login', name: 'login', handler: async () => runPage(renderLogin) },
  { path: '/register', name: 'register', handler: async () => runPage(renderRegister) },
  { path: '/admin', name: 'admin', handler: async () => runPage(renderAdminGate, { admin: true }) },
]);

router.onRouteChange = (route, pathname) => {
  const isAdmin = route.name === 'admin';
  document.body.dataset.layout = isAdmin ? 'admin' : 'shop';
  shopChrome?.classList.toggle('is-hidden', isAdmin);
  adminChrome?.classList.toggle('is-hidden', !isAdmin);

  if (!isAdmin) renderHeaderAuth();

  document.querySelectorAll('[data-nav-link]').forEach(link => {
    const href = link.getAttribute('href');
    const active =
      href === pathname ||
      (href === '/products' && (pathname.startsWith('/product') || pathname === '/products')) ||
      (href === '/wallet' && pathname === '/wallet') ||
      (href === '/checkout' && pathname === '/checkout') ||
      (href === '/' && pathname === '/');
    link.classList.toggle('active', active);
  });

  document.title = isAdmin
    ? `Admin — ${SITE_NAME}`
    : pathname.startsWith('/product/')
      ? `สินค้า — ${SITE_NAME}`
      : pathname === '/login'
        ? `เข้าสู่ระบบ — ${SITE_NAME}`
        : pathname === '/register'
          ? `สมัครสมาชิก — ${SITE_NAME}`
          : pathname === '/wallet'
            ? `เติมเงิน — ${SITE_NAME}`
            : SITE_NAME;
};

async function runPage(renderFn, options = {}) {
  const outlet = options.admin ? adminOutlet : shopOutlet;
  if (!outlet) return;

  if (sliderCleanup) {
    sliderCleanup();
    sliderCleanup = null;
  }

  outlet.classList.remove('page-enter');
  void outlet.offsetWidth;
  outlet.classList.add('page-enter');

  const result = await renderFn(outlet, ctx);
  bindPageIcons(outlet);
  if (typeof result === 'function') sliderCleanup = result;
}

function bindGlobalSearch() {
  const searchInput = document.querySelector('[data-search-input]');

  searchInput?.addEventListener('input', event => {
    setCatalogState({ search: event.target.value });
    const path = window.location.pathname;
    if (path === '/') renderHome(shopOutlet, ctx);
    else if (path === '/products') renderProducts(shopOutlet, ctx);
    else if (!path.startsWith('/product')) router.navigate('/products');
  });
}

document.querySelector('[data-contact]')?.addEventListener('click', e => {
  e.preventDefault();
  window.alert('ติดต่อแอดมิน — ใส่ลิงก์ LINE/Discord ทีหลัง');
});

window.addEventListener('customer-auth-change', () => {
  renderHeaderAuth();
  const path = window.location.pathname;
  if (path === '/checkout') renderCheckout(shopOutlet, ctx);
  if (path === '/wallet') renderWallet(shopOutlet);
});

window.addEventListener('wallet-change', () => {
  renderHeaderAuth();
  if (window.location.pathname === '/wallet') renderWallet(shopOutlet);
});

window.addEventListener('storage', e => {
  if (e.key === 'novastock_wallet_v1') {
    window.dispatchEvent(new Event('wallet-change'));
  }
  if (e.key === 'novastock_promotions_v1') {
    renderPromoBanner();
  }
});

window.addEventListener('promotions-change', () => {
  renderPromoBanner();
  const path = window.location.pathname;
  if (path === '/checkout') renderCheckout(shopOutlet, ctx);
});

window.addEventListener('error', e => captureException(e.error ?? e.message));
window.addEventListener('unhandledrejection', e => captureException(e.reason));

bindPageIcons(document);
initSentry();
seedPromotions();
seedDemoCustomers().then(() => {
  renderHeaderAuth();
  renderPromoBanner();
  initCartDrawer(document, cart, ctx);
  bindGlobalSearch();
  router.render();
});
