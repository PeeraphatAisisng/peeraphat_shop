import { fetchOrders, updateOrderStatus } from '../api/orders.js';
import { fetchProductsAdmin, patchProductStock } from '../api/products.js';
import { bindAdminProductModal } from '../components/admin-product-modal.js';
import {
  fetchCustomerPurchases,
  fetchCustomers,
  patchCustomerBalance,
  patchCustomerPurchaseStatus,
} from '../api/customers.js';
import { currency } from '../utils/currency.js';
import { getAdminUser, logout } from '../state/auth.js';
import { useSupabaseAuth } from '../state/customer-auth.js';
import { confirmDialog } from '../components/confirm-dialog.js';
import { showToast } from '../components/toast.js';
import { getNotificationOutbox } from '../services/order-notifications.js';
import {
  bindAdminPromotionsPanel,
  renderAdminPromotionsSection,
} from '../components/admin-promotions-panel.js';
import { icon } from '../components/icons.js';

function statusBadge(status) {
  const map = { paid: 'success', pending: 'warn', delivered: 'success' };
  return `<span class="badge ${map[status] ?? ''}">${status}</span>`;
}

function formatDate(iso) {
  try {
    return new Date(iso).toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
  } catch {
    return '-';
  }
}

function formatDateTime(iso) {
  try {
    return new Intl.DateTimeFormat('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return '—';
  }
}

const PURCHASE_STATUS_LABELS = {
  pending: 'รอจัดส่ง',
  delivered: 'จัดส่งแล้ว',
  ordered: 'สั่งซื้อแล้ว',
  paid: 'ชำระแล้ว',
};

function memberPurchaseRowHtml(p, userId) {
  return `
    <div class="member-order-item" data-purchase-id="${p.id}">
      <div class="member-order-info">
        <strong>#${p.orderId ?? p.id} · ${p.productTitle}</strong>
        <p>${p.productCategory} · จำนวน ${p.qty} · ${currency(p.price)}</p>
        <p class="member-order-date">${formatDateTime(p.createdAt)}</p>
        ${p.deliveryKey ? `<p class="member-order-key"><span>Key</span> <code>${p.deliveryKey}</code></p>` : ''}
      </div>
      <select class="member-order-status" data-purchase-status="${p.id}" data-purchase-user="${userId}">
        <option value="pending" ${p.status === 'pending' ? 'selected' : ''}>pending</option>
        <option value="delivered" ${p.status === 'delivered' ? 'selected' : ''}>delivered</option>
      </select>
      <span class="badge ${p.status === 'delivered' ? 'success' : 'warn'}">${PURCHASE_STATUS_LABELS[p.status] ?? p.status}</span>
    </div>`;
}

function memberOrdersPanelHtml(customer, purchases) {
  const list =
    purchases.length > 0
      ? purchases.map(p => memberPurchaseRowHtml(p, customer.id)).join('')
      : '<p class="empty-state">ยังไม่มีรายการสั่งซื้อ</p>';

  return `
    <header class="member-orders-head">
      <h4>ออเดอร์ของ @${customer.username}</h4>
      <span class="member-orders-count">${purchases.length} รายการ</span>
      <button type="button" class="btn-text" data-close-member-orders>ปิด</button>
    </header>
    <div class="member-orders-list">${list}</div>`;
}

function formatBirthday(value) {
  if (!value) return '—';
  try {
    return new Date(`${value}T12:00:00`).toLocaleDateString('th-TH', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return value;
  }
}

function stockRowHtml(p) {
  const displayTitle =
    p.category === 'account' && p.meta?.accountUsername ? `@${p.meta.accountUsername}` : p.title;
  const secret =
    p.category === 'account' && p.meta?.accountPassword
      ? '<span class="stock-secret" title="มี password">🔒</span>'
      : '';

  return `
    <div class="table-row stock-row-v2" data-product-id="${p.id}">
      <span class="pill-cat pill-cat-sm">${p.categoryLabel}</span>
      <span class="stock-name">${displayTitle} ${secret}</span>
      <span>${currency(p.price)}</span>
      <input type="number" min="0" value="${p.stock}" data-stock-input="${p.id}" class="stock-input" />
      <button type="button" class="btn-text" data-save-stock="${p.id}">บันทึก</button>
    </div>`;
}

export async function renderAdmin(outlet, ctx) {
  const [orders, products, customers] = await Promise.all([
    fetchOrders(),
    fetchProductsAdmin(),
    fetchCustomers(),
  ]);
  const user = getAdminUser();
  const storageNote = useSupabaseAuth()
    ? 'ข้อมูลจาก Supabase'
    : 'ข้อมูลสมาชิก (demo ใน browser นี้)';

  outlet.innerHTML = `
    <section class="admin-page reveal">
      <header class="admin-header">
        <div class="admin-header-title">
          ${icon('layout', 'icon-md')}
          <div>
            <h2>หลังบ้าน</h2>
            <p>${user ? `สวัสดี, ${user}` : 'Peeraphat Shop Admin'}</p>
          </div>
        </div>
        <div class="admin-header-actions">
          <a href="/" class="ghost" data-link>หน้าร้าน</a>
          <button type="button" class="ghost" data-admin-logout>${icon('logOut', 'icon-sm')} ออก</button>
        </div>
      </header>

      <div class="admin-stats">
        <article class="stat-card">
          ${icon('user', 'icon-stat')}
          <strong>${customers.length}</strong>
          <span>สมาชิก</span>
        </article>
        <article class="stat-card">
          ${icon('package', 'icon-stat')}
          <strong>${products.length}</strong>
          <span>สินค้า</span>
        </article>
        <article class="stat-card">
          ${icon('zap', 'icon-stat')}
          <strong>${orders.filter(o => o.status === 'pending').length}</strong>
          <span>รอตรวจ</span>
        </article>
      </div>

      ${renderAdminPromotionsSection()}

      <section class="admin-section" id="stock">
        <div class="admin-section-bar">
          <h3>${icon('package', 'icon-title')} ลงสินค้า / สต็อก (${products.length})</h3>
          <button type="button" class="btn-yellow" data-open-product-modal>
            ${icon('plus', 'icon-sm')} เพิ่มสินค้า
          </button>
        </div>

        <article class="admin-table admin-stock-list admin-stock-full">
          <p class="auth-note">แก้สต็อกแล้วกดบันทึก — ฟอร์มเปลี่ยนตามหมวด · รหัสบัญชีไม่โชว์หน้าร้าน</p>
          <div class="table-scroll">
            <div class="table-head stock-head-v2">
              <span>หมวด</span><span>ชื่อ</span><span>ราคา</span><span>สต็อก</span><span></span>
            </div>
            ${products.map(stockRowHtml).join('')}
          </div>
        </article>
      </section>

      <section class="admin-section">
        <h3>${icon('user', 'icon-title')} สมาชิก <small>${storageNote}</small></h3>
        <p class="auth-note">ใส่ยอดเครดิตแล้วกด「ยืนยัน」 · กด「ดูออเดอร์」ดูประวัติสั่งซื้อ</p>
        <article class="admin-table admin-table-wide">
          <div class="table-scroll">
            <div class="table-head members-head">
              <span>Username</span><span>อีเมล</span><span>เครดิต</span><span></span><span>รายการ</span><span>เบอร์</span><span>วันเกิด</span><span>สมัคร</span>
            </div>
            ${
              customers.length
                ? customers
                    .map(
                      c => `
            <div class="table-row members-row" data-member-row="${c.id}">
              <span>@${c.username || '—'}</span>
              <span class="member-email">${c.email}</span>
              <input type="number" min="0" step="1" value="${c.balance ?? 0}" data-balance-input="${c.id}" class="stock-input member-balance-input" aria-label="เครดิต @${c.username}" />
              <button type="button" class="btn-yellow btn-admin-confirm" data-save-balance="${c.id}" data-username="${c.username}">ยืนยัน</button>
              <button type="button" class="btn-text member-view-orders" data-view-member-orders="${c.id}">ดูออเดอร์</button>
              <span>${c.phone || '—'}</span>
              <span>${formatBirthday(c.birthday)}</span>
              <span>${formatDate(c.createdAt)}</span>
            </div>`
                    )
                    .join('')
                : '<p class="empty-state">ยังไม่มีสมาชิก</p>'
            }
          </div>
        </article>

        <article class="member-orders-panel is-hidden" data-member-orders-panel></article>
      </section>

      <section class="admin-section">
        <h3>${icon('message', 'icon-title')} แจ้งเตือน (Webhook / อีเมล)</h3>
        <article class="admin-table admin-notify-outbox">
          <p class="auth-note">ตั้ง <code>VITE_WEBHOOK_URL</code> ใน .env เพื่อยิง webhook จริง · อีเมลเก็บใน outbox (demo)</p>
          <div class="notify-outbox-list">
            ${
              getNotificationOutbox()
                .slice(0, 12)
                .map(
                  n => `
              <div class="notify-outbox-item">
                <strong>${n.kind === 'email' ? 'อีเมล' : 'ออเดอร์'} · ${formatDateTime(n.createdAt)}</strong>
                <p>${n.kind === 'email' ? `${n.subject ?? ''} → ${n.to || '—'}` : `#${n.payload?.order?.id ?? '—'} · ${n.webhook?.ok ? 'webhook OK' : n.webhook?.skipped ? 'ไม่มี webhook' : 'webhook ล้มเหลว'}`}</p>
              </div>`
                )
                .join('') || '<p class="empty-state">ยังไม่มีการแจ้งเตือน</p>'
            }
          </div>
        </article>
      </section>

      <section class="admin-section">
        <h3>ออเดอร์</h3>
        <article class="admin-table">
          <div class="table-scroll">
            <div class="table-head orders-head">
              <span>Order</span><span>User</span><span>Total</span><span>Status</span><span></span>
            </div>
            ${orders
              .map(
                order => `
            <div class="table-row orders-row" data-order-row="${order.id}">
              <strong>#${order.id}</strong>
              <span>${order.user}</span>
              <span>${currency(order.total)}</span>
              ${statusBadge(order.status)}
              <select data-order-status="${order.id}">
                <option value="pending" ${order.status === 'pending' ? 'selected' : ''}>pending</option>
                <option value="paid" ${order.status === 'paid' ? 'selected' : ''}>paid</option>
                <option value="delivered" ${order.status === 'delivered' ? 'selected' : ''}>delivered</option>
              </select>
            </div>`
              )
              .join('')}
          </div>
        </article>
      </section>
    </section>
  `;

  outlet.querySelector('[data-admin-logout]')?.addEventListener('click', () => {
    logout();
    ctx.navigate('/admin');
  });

  bindAdminProductModal(outlet, {
    onSuccess: () => renderAdmin(outlet, ctx),
  });

  bindAdminPromotionsPanel(outlet, () => renderAdmin(outlet, ctx));

  outlet.querySelectorAll('[data-save-stock]').forEach(btn => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.saveStock;
      const input = outlet.querySelector(`[data-stock-input="${id}"]`);
      await patchProductStock(id, input?.value ?? '0');
      btn.textContent = 'OK';
      window.setTimeout(() => {
        btn.textContent = 'บันทึก';
      }, 1200);
    });
  });

  outlet.querySelectorAll('[data-order-status]').forEach(select => {
    select.addEventListener('change', async () => {
      await updateOrderStatus(select.dataset.orderStatus, select.value);
      renderAdmin(outlet, ctx);
    });
  });

  outlet.addEventListener('click', async e => {
    const btn = e.target.closest('[data-save-balance]');
    if (!btn) return;

    const userId = btn.dataset.saveBalance;
    const username = btn.dataset.username ?? userId;
    const input = outlet.querySelector(`[data-balance-input="${userId}"]`);
    const nextAmount = Math.max(0, Math.round(Number(input?.value ?? 0)));

    if (Number.isNaN(nextAmount)) {
      showToast('กรอกยอดเครดิตเป็นตัวเลข', 'error');
      return;
    }

    const ok = await confirmDialog({
      title: 'ยืนยันเครดิต',
      message: `ตั้งเครดิต @${username} เป็น <strong>${currency(nextAmount)}</strong>?`,
      confirmLabel: 'ยืนยัน',
    });
    if (!ok) return;

    btn.disabled = true;
    const result = await patchCustomerBalance(userId, nextAmount);
    btn.disabled = false;

    if (!result || result.error) {
      showToast(result?.error ?? 'บันทึกไม่สำเร็จ', 'error');
      return;
    }

    if (input) input.value = String(result.balance);
    showToast(`บันทึกเครดิต @${username} เป็น ${currency(result.balance)} แล้ว`, 'ok');
  });

  const ordersPanel = outlet.querySelector('[data-member-orders-panel]');

  async function openMemberOrders(userId) {
    const customer = customers.find(c => c.id === userId);
    if (!customer || !ordersPanel) return;

    const purchases = await fetchCustomerPurchases(userId);
    ordersPanel.dataset.activeUserId = userId;
    ordersPanel.innerHTML = memberOrdersPanelHtml(customer, purchases);
    ordersPanel.classList.remove('is-hidden');

    ordersPanel.querySelector('[data-close-member-orders]')?.addEventListener('click', () => {
      ordersPanel.classList.add('is-hidden');
      ordersPanel.innerHTML = '';
    });

    ordersPanel.querySelectorAll('[data-purchase-status]').forEach(select => {
      select.addEventListener('change', async () => {
        const purchaseId = select.dataset.purchaseStatus;
        const uid = select.dataset.purchaseUser;
        await patchCustomerPurchaseStatus(uid, purchaseId, select.value);
        await openMemberOrders(uid);
      });
    });

    ordersPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  outlet.querySelectorAll('[data-view-member-orders]').forEach(btn => {
    btn.addEventListener('click', () => openMemberOrders(btn.dataset.viewMemberOrders));
  });
}
