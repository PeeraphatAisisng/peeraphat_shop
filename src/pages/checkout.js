import { fetchProducts } from '../api/products.js';
import { createOrder } from '../api/orders.js';
import { showToast } from '../components/toast.js';
import { getCustomer, isCustomerLoggedIn } from '../state/customer-auth.js';
import { addPurchases } from '../state/wallet.js';
import { loginUrl } from '../utils/customer-guard.js';
import { recordPromoUse } from '../state/promotions.js';
import { currency } from '../utils/currency.js';
import { calculateOrderTotals } from '../utils/pricing.js';

const SHIPPING_FEE = 25;

const stepLabels = [
  { title: 'ตะกร้า', desc: '' },
  { title: 'ข้อมูล', desc: '' },
  { title: 'ชำระเงิน', desc: '' },
];

function renderStepIndicator(step) {
  return stepLabels
    .map(
      (item, index) => `
    <div class="checkout-step ${index === step ? 'active' : ''} ${index < step ? 'done' : ''}">
      <strong>${index + 1}. ${item.title}</strong>
      ${item.desc ? `<p>${item.desc}</p>` : ''}
    </div>`
    )
    .join('');
}

function renderTotalsBlock(totals, { showPromo = true, promoCode = '' } = {}) {
  const rows = [];
  if (totals.catalogSavings > 0) {
    rows.push(
      `<div class="checkout-total-discount"><span>ประหยัดจากราคาเดิม</span><strong>−${currency(totals.catalogSavings)}</strong></div>`
    );
  }
  rows.push(
    `<div><span>ยอดสินค้า</span><strong>${currency(totals.subtotalBeforePromo)}</strong></div>`
  );
  if (totals.promoDiscount > 0) {
    rows.push(
      `<div class="checkout-total-discount"><span>${totals.promoLabel}</span><strong>−${currency(totals.promoDiscount)}</strong></div>`
    );
  }
  if (totals.shippingFee) {
    rows.push(`<div><span>ค่าธรรมเนียม</span><strong>${currency(totals.shippingFee)}</strong></div>`);
  }
  rows.push(
    `<div class="total-row"><span>รวมทั้งสิ้น</span><strong>${currency(totals.total)}</strong></div>`
  );

  const promoBlock = showPromo
    ? `
      <div class="checkout-promo">
        <label class="checkout-promo-label">โค้ดส่วนลด</label>
        <div class="checkout-promo-row">
          <input type="text" class="auth-input" data-promo-input placeholder="เช่น SALE10" value="${promoCode}" autocomplete="off" />
          <button type="button" class="ghost" data-apply-promo>ใช้โค้ด</button>
        </div>
        ${totals.promoError ? `<p class="checkout-promo-error">${totals.promoError}</p>` : ''}
        ${totals.promo && !totals.promoError ? `<p class="checkout-promo-ok">ใช้โค้ด ${totals.promo.code} แล้ว</p>` : ''}
      </div>`
    : '';

  return `${promoBlock}<div class="checkout-totals">${rows.join('')}</div>`;
}

function renderCartStep(lines, totals, promoCode) {
  if (!lines.length) {
    return `
      <div class="checkout-panel">
        <p class="empty-state">ตะกร้าว่าง</p>
        <a href="/products" class="btn-yellow" data-link>เลือกสินค้า</a>
      </div>`;
  }

  const lineHtml = lines
    .map(
      line => `
    <div class="cart-line" data-line="${line.id}">
      <div>
        <strong>${line.title}</strong>
        <p>${line.categoryLabel} · ${
          line.listPrice > line.unitPrice
            ? `<s>${currency(line.listPrice)}</s> ${currency(line.unitPrice)}`
            : currency(line.unitPrice)
        }${line.discountPercent > 0 ? ` <span class="line-discount-pct">-${line.discountPercent}%</span>` : ''}</p>
      </div>
      <div class="line-actions">
        <div class="qty-control compact">
          <button type="button" data-line-minus="${line.id}">−</button>
          <span>${line.qty}</span>
          <button type="button" data-line-plus="${line.id}">+</button>
        </div>
        <strong>${currency(line.lineTotal)}</strong>
        <button type="button" class="btn-text" data-line-remove="${line.id}">ลบ</button>
      </div>
    </div>`
    )
    .join('');

  return `
    <div class="checkout-panel">
      <div class="checkout-lines">${lineHtml}</div>
      ${renderTotalsBlock(totals, { showPromo: true, promoCode })}
    </div>`;
}

function renderFormStep(form) {
  return `
    <form class="checkout-panel form-stack" data-checkout-form>
      <label>ชื่อผู้สั่ง
        <input name="name" required value="${form.name}" placeholder="ชื่อจริงหรือชื่อเล่น" />
      </label>
      <label>Roblox username
        <input name="robloxUser" required value="${form.robloxUser}" placeholder="เช่น mika.store" />
      </label>
      <label>ช่องทางรับของ
        <select name="channel">
          <option value="discord" ${form.channel === 'discord' ? 'selected' : ''}>Discord</option>
          <option value="line" ${form.channel === 'line' ? 'selected' : ''}>LINE</option>
          <option value="email" ${form.channel === 'email' ? 'selected' : ''}>Email</option>
        </select>
      </label>
      <label>หมายเหตุ (ถ้ามี)
        <input name="note" value="${form.note}" placeholder="รายละเอียดเพิ่ม" />
      </label>
    </form>`;
}

function renderPaymentStep(totals, promoCode) {
  return `
    <div class="checkout-panel form-stack">
      ${renderTotalsBlock(totals, { showPromo: true, promoCode })}
      <p class="checkout-pay-amount">โอนยอด <strong>${currency(totals.total)}</strong> แล้วอัปโหลดสลิป</p>
      <label>อัปโหลดสลิป
        <input type="file" accept="image/*" data-slip-input />
      </label>
      <div class="slip-preview" data-slip-preview>ยังไม่ได้เลือกไฟล์</div>
      <p class="muted-note">อัปสลิปแล้วกดยืนยัน</p>
    </div>`;
}

function bindCheckoutEvents(outlet, ctx, meta) {
  const { cart, checkout } = ctx;
  const { lines, totals, products } = meta;
  const { step } = checkout.get();

  outlet.querySelector('[data-apply-promo]')?.addEventListener('click', () => {
    const code = outlet.querySelector('[data-promo-input]')?.value?.trim() ?? '';
    checkout.setPromoCode(code);
    renderCheckout(outlet, ctx);
  });

  outlet.querySelectorAll('[data-line-minus]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.lineMinus;
      const entry = cart.find(id);
      if (entry) cart.setQty(id, entry.qty - 1);
      renderCheckout(outlet, ctx);
    });
  });

  outlet.querySelectorAll('[data-line-plus]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.linePlus;
      const entry = cart.find(id);
      const product = products.find(p => p.id === id);
      if (entry && product) cart.setQty(id, Math.min(product.stock, entry.qty + 1));
      renderCheckout(outlet, ctx);
    });
  });

  outlet.querySelectorAll('[data-line-remove]').forEach(btn => {
    btn.addEventListener('click', () => {
      cart.remove(btn.dataset.lineRemove);
      renderCheckout(outlet, ctx);
    });
  });

  const formEl = outlet.querySelector('[data-checkout-form]');
  formEl?.addEventListener('input', () => {
    const data = new FormData(formEl);
    checkout.updateForm({
      name: data.get('name')?.toString() ?? '',
      robloxUser: data.get('robloxUser')?.toString() ?? '',
      channel: data.get('channel')?.toString() ?? 'discord',
      note: data.get('note')?.toString() ?? '',
    });
  });

  const slipInput = outlet.querySelector('[data-slip-input]');
  const slipPreview = outlet.querySelector('[data-slip-preview]');
  slipInput?.addEventListener('change', () => {
    const file = slipInput.files?.[0];
    slipPreview.textContent = file ? file.name : 'ยังไม่ได้เลือกไฟล์';
  });

  outlet.querySelector('[data-checkout-prev]')?.addEventListener('click', () => {
    checkout.prev();
    renderCheckout(outlet, ctx);
  });

  outlet.querySelector('[data-checkout-next]')?.addEventListener('click', () => {
    if (step === 1 && formEl && !formEl.reportValidity()) return;
    checkout.next();
    renderCheckout(outlet, ctx);
  });

  outlet.querySelector('[data-checkout-submit]')?.addEventListener('click', async () => {
    if (!isCustomerLoggedIn()) {
      ctx.navigate(loginUrl('/checkout'));
      return;
    }
    const { form } = checkout.get();
    const customer = getCustomer();
    const order = await createOrder({
      name: form.name,
      robloxUser: form.robloxUser,
      channel: form.channel,
      note: form.note,
      customerId: customer?.id,
      customerEmail: customer?.email,
      total: totals.total,
      promoCode: totals.promo?.code ?? '',
      itemCount: lines.reduce((s, l) => s + l.qty, 0),
      lines: lines.map(line => ({
        id: line.id,
        title: line.title,
        qty: line.qty,
        price: line.lineTotal,
      })),
    });
    if (order?.error) {
      showToast(order.error, 'error');
      return;
    }
    if (totals.promo?.code) recordPromoUse(totals.promo.code);

    if (customer) {
      addPurchases(
        customer.id,
        lines.map(line => ({
          title: line.title,
          categoryLabel: line.categoryLabel,
          qty: line.qty,
          price: line.unitPrice,
          lineTotal: line.lineTotal,
        })),
        { orderId: order.id, createdAt: order.createdAt }
      );
    }

    cart.clear();
    checkout.reset();
    outlet.innerHTML = `
      <section class="checkout-success reveal">
        <h3>สำเร็จ #${order.id}</h3>
        <p class="checkout-notify-hint">ส่งอีเมล/webhook แล้ว (ดูในแอดมิน → แจ้งเตือน)</p>
        <div class="hero-actions">
          <a href="/wallet?tab=inventory" class="ghost" data-link>คลังสินค้า</a>
          <a href="/products" class="btn-yellow" data-link>ซื้อต่อ</a>
        </div>
      </section>
    `;
  });
}

function renderLoginRequired() {
  return `
    <section class="block reveal checkout-page">
      <div class="checkout-auth-gate">
        <p class="wallet-eyebrow">ชำระเงิน</p>
        <h2 class="wallet-title">เข้าสู่ระบบก่อนสั่งซื้อ</h2>
        <p class="wallet-lead">ต้องมีบัญชีเพื่อยืนยันคำสั่งซื้อ ดูคลังสินค้า และเติมเครดิต</p>
        <div class="checkout-auth-actions">
          <a href="${loginUrl('/checkout')}" class="btn-yellow" data-link>เข้าสู่ระบบ</a>
          <a href="/register?next=${encodeURIComponent('/checkout')}" class="ghost" data-link>สมัครสมาชิก</a>
        </div>
        <a href="/products" class="checkout-auth-back" data-link>← เลือกสินค้าต่อ</a>
      </div>
    </section>`;
}

export async function renderCheckout(outlet, ctx) {
  if (!isCustomerLoggedIn()) {
    outlet.innerHTML = renderLoginRequired();
    return;
  }

  const { cart, checkout } = ctx;
  const customer = getCustomer();
  if (customer && checkout.get().step === 1 && !checkout.get().form.name) {
    checkout.updateForm({
      name: customer.username,
    });
  }
  const products = await fetchProducts();
  const lines = cart.resolve(products);
  const { step, form, promoCode } = checkout.get();
  const totals = calculateOrderTotals(lines, promoCode, SHIPPING_FEE);

  let mainPanel = '';
  if (step === 0) mainPanel = renderCartStep(lines, totals, promoCode);
  else if (step === 1) mainPanel = renderFormStep(form);
  else mainPanel = renderPaymentStep(totals, promoCode);

  outlet.innerHTML = `
    <section class="block reveal checkout-page">
      <h2 class="block-title">ชำระเงิน</h2>
      <div class="checkout-layout">
        <aside class="checkout-sidebar">${renderStepIndicator(step)}</aside>
        <div class="checkout-main">
          ${mainPanel}
          <div class="checkout-nav">
            <button type="button" class="ghost" data-checkout-prev ${step === 0 ? 'disabled' : ''}>ย้อน</button>
            ${
              step < 2
                ? `<button type="button" class="btn-yellow" data-checkout-next ${!lines.length && step === 0 ? 'disabled' : ''}>ถัดไป</button>`
                : `<button type="button" class="btn-yellow" data-checkout-submit ${!lines.length ? 'disabled' : ''}>ยืนยัน</button>`
            }
          </div>
        </div>
      </div>
    </section>
  `;

  bindCheckoutEvents(outlet, ctx, { lines, totals, products });
}
