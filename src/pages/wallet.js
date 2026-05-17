import { getCustomer, isCustomerLoggedIn } from '../state/customer-auth.js';
import {
  createTopup,
  getBalance,
  getPurchases,
  getTopups,
  MAX_TOPUP,
  MIN_TOPUP,
  seedDemoPurchases,
} from '../state/wallet.js';
import { showToast } from '../components/toast.js';
import { rateLimit, rateLimitMessage } from '../lib/rate-limit.js';
import { icon } from '../components/icons.js';
import { currency } from '../utils/currency.js';

const QUICK_AMOUNTS = [50, 100, 300, 500, 1000];

const STATUS_LABELS = {
  ordered: 'สั่งซื้อแล้ว',
  paid: 'สั่งซื้อแล้ว',
  pending: 'รอจัดส่ง',
  delivered: 'จัดส่งแล้ว',
};

function formatDate(iso) {
  return new Intl.DateTimeFormat('th-TH', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(iso));
}

function renderLoginGate() {
  return `
    <section class="wallet-page reveal">
      <div class="wallet-hero wallet-hero--guest">
        <div>
          <p class="wallet-eyebrow">กระเป๋าเงิน</p>
          <h2 class="wallet-title">เติมเงิน & คลังสินค้า</h2>
          <p class="wallet-lead">เข้าสู่ระบบเพื่อเติมเครดิต ดูประวัติเติมเงิน และสินค้าที่ซื้อแล้ว</p>
        </div>
        <a href="/login" class="btn-yellow" data-link>เข้าสู่ระบบ</a>
      </div>
    </section>`;
}

function renderBalanceCard(user, balance) {
  return `
    <div class="wallet-balance-card">
      <div class="wallet-balance-inner">
        <div class="wallet-balance-meta">
          <span class="wallet-eyebrow">ยอดเครดิต</span>
          <p class="wallet-user">@${user.username}</p>
        </div>
        <p class="wallet-balance-amount">${currency(balance)}</p>
        <button type="button" class="btn-yellow wallet-topup-cta" data-open-topup-modal>
          ${icon('plus', 'icon-sm', 18)} เติมเงิน
        </button>
      </div>
    </div>`;
}

function renderTopupTab(topups) {
  const historyHtml = topups.length
    ? topups
        .map(
          t => `
        <article class="wallet-history-item">
          <div class="wallet-history-main">
            <span class="wallet-history-icon">${icon('zap', 'icon-sm', 18)}</span>
            <div>
              <strong>เติมเงิน ${currency(t.amount)}</strong>
              <p>${formatDate(t.createdAt)} · ${t.method === 'admin' ? (t.note || 'แอดมินปรับยอด') : 'PromptPay'}</p>
            </div>
          </div>
          <span class="wallet-badge wallet-badge--ok">สำเร็จ</span>
        </article>`
        )
        .join('')
    : `
      <div class="wallet-empty">
        <span data-icon="package" data-icon-size="32"></span>
        <p>ยังไม่มีประวัติเติมเงิน</p>
      </div>`;

  return `
    <div class="wallet-tab-panel" data-wallet-panel="topup">
      <div class="wallet-promptpay-card">
        <div class="wallet-promptpay-logo" aria-hidden="true">
          <span>PromptPay</span>
        </div>
        <p class="wallet-promptpay-note">
          รองรับเฉพาะการโอนผ่านธนาคาร · ไม่รองรับทรูมันนี่วอลเล็ท
        </p>
      </div>

      <ul class="wallet-warnings">
        <li><span data-icon="shield" data-icon-size="16"></span> ไม่มีการคืนเงินหลังเติมสำเร็จ</li>
        <li><span data-icon="shield" data-icon-size="16"></span> ตรวจสอบจำนวนเงินก่อนยืนยันทุกครั้ง</li>
        <li><span data-icon="shield" data-icon-size="16"></span> ห้ามโอนจากบัญชีม้า — อาจถูกระงับบัญชี</li>
      </ul>

      <div class="wallet-form-card">
        <h3>กรอกจำนวนเงิน</h3>
        <p class="wallet-form-hint">กรุณากรอกจำนวนเงินที่ต้องการเติม</p>
        <div class="wallet-quick-amounts">
          ${QUICK_AMOUNTS.map(
            a => `<button type="button" class="wallet-chip" data-quick-amount="${a}">฿${a}</button>`
          ).join('')}
        </div>
        <label class="wallet-field">
          <span>จำนวนเงิน (บาท)</span>
          <input type="number" inputmode="numeric" min="${MIN_TOPUP}" max="${MAX_TOPUP}" placeholder="กรุณากรอกจำนวนเงิน" data-topup-amount />
        </label>
        <p class="wallet-limit">จำนวนเงินขั้นต่ำ ${currency(MIN_TOPUP)} - สูงสุด ${currency(MAX_TOPUP)}</p>
        <button type="button" class="btn-yellow full wallet-next-btn" data-open-topup-modal>
          ถัดไป ${icon('chevronRight', 'icon-sm', 18)}
        </button>
      </div>

      <section class="wallet-history-section">
        <h3><span data-icon="clock" data-icon-size="20"></span> ประวัติเติมเงิน</h3>
        <div class="wallet-history-list">${historyHtml}</div>
      </section>
    </div>`;
}

function renderOrderStepper(status) {
  const steps = [
    { key: 'ordered', label: 'สั่งซื้อ' },
    { key: 'pending', label: 'รอจัดส่ง' },
    { key: 'delivered', label: 'จัดส่งแล้ว' },
  ];
  const idx = status === 'delivered' ? 2 : status === 'pending' ? 1 : 0;

  return `
    <div class="wallet-stepper" aria-label="สถานะคำสั่งซื้อ">
      ${steps
        .map((s, i) => {
          const done = i <= idx;
          return `
          <div class="wallet-step ${done ? 'done' : ''}">
            <span class="wallet-step-dot">${done ? icon('check', 'icon-xs', 14) : i + 1}</span>
            <span class="wallet-step-label">${s.label}</span>
          </div>
          ${i < steps.length - 1 ? '<span class="wallet-step-line"></span>' : ''}`;
        })
        .join('')}
    </div>`;
}

function renderInventoryTab(purchases, filter) {
  const filters = [
    { id: 'all', label: 'ทั้งหมด' },
    { id: 'ordered', label: 'สั่งซื้อแล้ว' },
    { id: 'pending', label: 'รอจัดส่ง' },
    { id: 'delivered', label: 'จัดส่งแล้ว' },
  ];

  const cards = purchases.length
    ? purchases
        .map(p => {
          const statusLabel = STATUS_LABELS[p.status] ?? p.status;
          const badgeClass =
            p.status === 'delivered' ? 'wallet-badge--ok' : p.status === 'pending' ? 'wallet-badge--wait' : '';
          return `
        <article class="wallet-order-card">
          <header class="wallet-order-head">
            <span>เลขที่รายการ: #${p.orderId ?? p.id}</span>
            <span class="wallet-badge ${badgeClass}">${statusLabel}</span>
          </header>
          <div class="wallet-order-product">
            <span class="wallet-product-icon">N</span>
            <div>
              <strong>${p.productTitle}</strong>
              <p>${p.productCategory}</p>
            </div>
          </div>
          ${renderOrderStepper(p.status)}
          <div class="wallet-order-meta">
            <span>จำนวน: ${p.qty}</span>
            <span>ราคา: ${currency(p.price)}</span>
            <span>วันที่: ${formatDate(p.createdAt)}</span>
          </div>
          ${
            p.status === 'delivered' && p.deliveryKey
              ? `
          <div class="wallet-delivery-box">
            <div class="wallet-delivery-head">
              <span>ข้อมูลที่ได้รับ</span>
              <button type="button" class="btn-text wallet-copy-btn" data-copy-key="${p.deliveryKey}" aria-label="คัดลอก">
                ${icon('copy', 'icon-sm', 16)} คัดลอก
              </button>
            </div>
            <p class="wallet-delivery-updated">อัปเดตล่าสุด: ${formatDate(p.deliveredAt ?? p.createdAt)}</p>
            <p class="wallet-delivery-key"><span>Key</span> <code>${p.deliveryKey}</code></p>
            ${p.howToUse ? `<a href="${p.howToUse}" target="_blank" rel="noopener" class="wallet-howto">วิธีใช้งาน →</a>` : ''}
          </div>`
              : p.status === 'pending'
                ? `<p class="wallet-pending-note">กำลังจัดส่ง — จะแจ้งเมื่อพร้อมรับสินค้า</p>`
                : ''
          }
        </article>`;
        })
        .join('')
    : `
      <div class="wallet-empty">
        <span data-icon="package" data-icon-size="32"></span>
        <p>ยังไม่มีสินค้าในคลัง</p>
        <a href="/products" class="btn-yellow" data-link>เลือกสินค้า</a>
      </div>`;

  return `
    <div class="wallet-tab-panel" data-wallet-panel="inventory">
      <div class="wallet-inventory-head">
        <div>
          <h3>คลังสินค้า</h3>
          <p>สินค้าทั้งหมดที่คุณสั่งซื้อ</p>
        </div>
      </div>
      <div class="wallet-filters" role="tablist">
        ${filters
          .map(
            f => `
          <button type="button" class="wallet-filter ${f.id === filter ? 'active' : ''}" data-inventory-filter="${f.id}">
            ${f.label}
          </button>`
          )
          .join('')}
      </div>
      <div class="wallet-order-list">${cards}</div>
    </div>`;
}

function renderTopupModal(step, amount) {
  const hidden = step === 0 ? 'is-hidden' : '';
  return `
    <div class="wallet-modal-backdrop ${hidden}" data-topup-modal-backdrop aria-hidden="${step === 0}">
      <div class="wallet-modal" role="dialog" aria-labelledby="topup-modal-title" data-topup-modal>
        <header class="wallet-modal-head">
          <h3 id="topup-modal-title">${step === 1 ? 'ชำระเงิน' : step === 2 ? 'เติมเงินสำเร็จ' : 'เติมเงิน'}</h3>
          <button type="button" class="btn-text wallet-modal-close" data-close-topup-modal aria-label="ปิด">
            ${icon('x', 'icon-sm', 20)}
          </button>
        </header>
        ${
          step === 1
            ? `
          <div class="wallet-modal-body">
            <p class="wallet-modal-amount">ยอดชำระ <strong>${currency(amount)}</strong></p>
            <div class="wallet-qr-mock">
              <div class="wallet-qr-frame">
                <div class="wallet-qr-pattern" aria-hidden="true"></div>
                <span class="wallet-qr-label">สแกน PromptPay</span>
              </div>
              <p class="wallet-qr-account">บัญชี: Peeraphat Shop · ธ.กสิกร · xxx-x-xx890-1</p>
            </div>
            <p class="wallet-modal-hint">โอนแล้วกดยืนยัน — ระบบจะเติมเครดิตทันที (demo)</p>
            <div class="wallet-modal-actions">
              <button type="button" class="ghost" data-close-topup-modal>ยกเลิก</button>
              <button type="button" class="btn-yellow" data-confirm-topup>ยืนยันการโอน</button>
            </div>
          </div>`
            : `
          <div class="wallet-modal-body wallet-modal-success">
            <span class="wallet-success-icon">${icon('check', '', 40)}</span>
            <p>เติมเงิน <strong>${currency(amount)}</strong> สำเร็จ</p>
            <button type="button" class="btn-yellow full" data-close-topup-modal>ปิด</button>
          </div>`
        }
      </div>
    </div>`;
}

function bindWalletEvents(outlet, state) {
  let pendingAmount = 0;

  const closeModal = () => {
    pendingAmount = 0;
    document.body.classList.remove('modal-open');
    outlet.querySelector('[data-topup-modal-backdrop]')?.classList.add('is-hidden');
    outlet.querySelector('[data-topup-modal-backdrop]')?.setAttribute('aria-hidden', 'true');
  };

  const openModal = (amount) => {
    const value = Math.round(Number(amount));
    if (Number.isNaN(value) || value < MIN_TOPUP || value > MAX_TOPUP) {
      window.alert(`จำนวนเงินขั้นต่ำ ${currency(MIN_TOPUP)} - สูงสุด ${currency(MAX_TOPUP)}`);
      return;
    }
    pendingAmount = value;
    document.body.classList.add('modal-open');
    const host = outlet.querySelector('[data-wallet-modal-host]');
    if (host) host.innerHTML = renderTopupModal(1, pendingAmount);
    const backdrop = outlet.querySelector('[data-topup-modal-backdrop]');
    backdrop?.classList.remove('is-hidden');
    backdrop?.setAttribute('aria-hidden', 'false');
    bindModalOnly(outlet, {
      closeModal,
      onConfirm: () => confirmTopup(outlet, state, pendingAmount, closeModal),
    });
  };

  outlet.querySelectorAll('[data-open-topup-modal]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = outlet.querySelector('[data-topup-amount]');
      const amount = input?.value || pendingAmount || QUICK_AMOUNTS[0];
      openModal(amount);
    });
  });

  outlet.querySelectorAll('[data-quick-amount]').forEach(btn => {
    btn.addEventListener('click', () => {
      const input = outlet.querySelector('[data-topup-amount]');
      if (input) input.value = btn.dataset.quickAmount;
    });
  });

  outlet.querySelectorAll('[data-inventory-filter]').forEach(btn => {
    btn.addEventListener('click', () => {
      renderWallet(outlet, { ...state, filter: btn.dataset.inventoryFilter });
    });
  });

  outlet.querySelectorAll('[data-copy-key]').forEach(btn => {
    btn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(btn.dataset.copyKey);
        const label = btn.innerHTML;
        btn.innerHTML = `${icon('check', 'icon-sm', 16)} คัดลอกแล้ว`;
        setTimeout(() => {
          btn.innerHTML = label;
        }, 2000);
      } catch {
        window.alert('คัดลอกไม่สำเร็จ');
      }
    });
  });

  outlet.querySelectorAll('[data-wallet-tab]').forEach(tab => {
    tab.addEventListener('click', () => {
      renderWallet(outlet, { ...state, tab: tab.dataset.walletTab });
    });
  });

  bindModalOnly(outlet, { closeModal, onConfirm: null });

  const backdrop = outlet.querySelector('[data-topup-modal-backdrop]');
  backdrop?.addEventListener('click', e => {
    if (e.target === backdrop) closeModal();
  });
}

function bindModalOnly(outlet, { closeModal, onConfirm }) {
  outlet.querySelectorAll('[data-close-topup-modal]').forEach(btn => {
    btn.onclick = () => closeModal();
  });
  const confirm = outlet.querySelector('[data-confirm-topup]');
  if (confirm) confirm.onclick = () => onConfirm?.();
}

async function confirmTopup(outlet, state, amount, closeModal) {
  const user = getCustomer();
  if (!user) return;
  const limited = rateLimit('wallet:topup', { max: 10, windowMs: 60_000 });
  if (!limited.ok) {
    showToast(rateLimitMessage(limited.retryAfterMs), 'error');
    return;
  }
  const result = createTopup(user.id, amount);
  if (!result.ok) {
    window.alert(result.error);
    return;
  }
  const host = outlet.querySelector('[data-wallet-modal-host]');
  if (host) host.innerHTML = renderTopupModal(2, amount);
  const backdrop = outlet.querySelector('[data-topup-modal-backdrop]');
  backdrop?.classList.remove('is-hidden');
  bindModalOnly(outlet, {
    closeModal: () => {
      closeModal();
      renderWallet(outlet, state);
    },
    onConfirm: null,
  });
}

export async function renderWallet(outlet, state = {}) {
  const params = new URLSearchParams(window.location.search);
  const tab = state.tab ?? (params.get('tab') === 'inventory' ? 'inventory' : 'topup');
  const filter = state.filter ?? 'all';

  if (!isCustomerLoggedIn()) {
    outlet.innerHTML = renderLoginGate();
    return;
  }

  const user = getCustomer();
  seedDemoPurchases(user.id);

  const balance = getBalance(user.id);
  const topups = getTopups(user.id);
  const purchases = getPurchases(user.id, filter);

  outlet.innerHTML = `
    <section class="wallet-page reveal">
      ${renderBalanceCard(user, balance)}

      <div class="wallet-tabs" role="tablist">
        <button type="button" class="wallet-tab ${tab === 'topup' ? 'active' : ''}" data-wallet-tab="topup">
          ${icon('zap', 'icon-sm', 18)} เติมเงิน
        </button>
        <button type="button" class="wallet-tab ${tab === 'inventory' ? 'active' : ''}" data-wallet-tab="inventory">
          ${icon('package', 'icon-sm', 18)} คลังสินค้า
        </button>
      </div>

      ${tab === 'inventory' ? renderInventoryTab(purchases, filter) : renderTopupTab(topups)}

      <div data-wallet-modal-host>${renderTopupModal(0, 0)}</div>
    </section>
  `;

  bindWalletEvents(outlet, { tab, filter });
}
