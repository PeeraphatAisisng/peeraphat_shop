import {
  deletePromoCode,
  getPromoCodes,
  getPromotionSettings,
  getStoreSale,
  savePromotionSettings,
  saveStoreSale,
  upsertPromoCode,
} from '../state/promotions.js';
import { showToast } from './toast.js';
import { icon } from './icons.js';

function toDatetimeLocal(iso) {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    const pad = n => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return '';
  }
}

function fromDatetimeLocal(value) {
  if (!value) return null;
  return new Date(value).toISOString();
}

function promoRowHtml(p) {
  const typeLabel = p.type === 'fixed' ? `-${p.value}฿` : `-${p.value}%`;
  return `
    <div class="table-row promo-row" data-promo-id="${p.id}">
      <strong>${p.code}</strong>
      <span>${typeLabel}</span>
      <span>ขั้นต่ำ ${p.minSubtotal}฿</span>
      <span>${p.usedCount}${p.maxUses ? `/${p.maxUses}` : ''}</span>
      <span class="badge ${p.active ? 'success' : 'warn'}">${p.active ? 'เปิด' : 'ปิด'}</span>
      <button type="button" class="btn-text" data-edit-promo="${p.id}">แก้</button>
      <button type="button" class="btn-text is-danger" data-delete-promo="${p.id}">ลบ</button>
    </div>`;
}

export function renderAdminPromotionsSection() {
  const settings = getPromotionSettings();
  const storeSale = getStoreSale();
  const codes = getPromoCodes();

  return `
    <section class="admin-section" id="promotions">
      <h3>${icon('zap', 'icon-title')} โปรโมชัน</h3>
      <p class="auth-note">ลดทั้งร้าน · โค้ดส่วนลด (SALE10) · ช่วงเวลาเริ่ม–จบอัตโนมัติ</p>

      <article class="admin-panel promo-settings-panel">
        <h4>ตั้งค่าทั่วไป</h4>
        <label class="admin-check">
          <input type="checkbox" data-setting-auto-calc ${settings.autoCalcFromOldPrice ? 'checked' : ''} />
          คำนวณราคาขายจากราคาเดิม + % ในฟอร์มสินค้า
        </label>
        <label class="admin-check">
          <input type="checkbox" data-setting-show-pct ${settings.showCatalogDiscountPercent ? 'checked' : ''} />
          แสดง % ลดบนการ์ดสินค้า
        </label>
        <button type="button" class="btn-yellow btn-sm" data-save-promo-settings>บันทึกตั้งค่า</button>
      </article>

      <article class="admin-panel promo-store-panel">
        <h4>ลดทั้งร้าน (%)</h4>
        <form class="promo-form-grid" data-store-sale-form>
          <label class="admin-check">
            <input type="checkbox" name="active" ${storeSale.active ? 'checked' : ''} />
            เปิดใช้งาน
          </label>
          <label>
            <span>ชื่อโปร</span>
            <input name="label" class="auth-input" value="${storeSale.label ?? ''}" />
          </label>
          <label>
            <span>ลด (%)</span>
            <input name="percent" type="number" class="auth-input" min="0" max="90" value="${storeSale.percent ?? 0}" />
          </label>
          <label>
            <span>เริ่ม</span>
            <input name="startsAt" type="datetime-local" class="auth-input" value="${toDatetimeLocal(storeSale.startsAt)}" />
          </label>
          <label>
            <span>สิ้นสุด</span>
            <input name="endsAt" type="datetime-local" class="auth-input" value="${toDatetimeLocal(storeSale.endsAt)}" />
          </label>
          <button type="submit" class="btn-yellow">บันทึกลดทั้งร้าน</button>
        </form>
      </article>

      <article class="admin-panel promo-codes-panel">
        <div class="admin-section-bar">
          <h4>โค้ดส่วนลด (${codes.length})</h4>
          <button type="button" class="btn-yellow btn-sm" data-open-promo-form>+ เพิ่มโค้ด</button>
        </div>
        <div class="table-head promo-head">
          <span>โค้ด</span><span>ส่วนลด</span><span>ขั้นต่ำ</span><span>ใช้แล้ว</span><span>สถานะ</span><span></span><span></span>
        </div>
        <div class="promo-codes-list" data-promo-codes-list>
          ${codes.length ? codes.map(promoRowHtml).join('') : '<p class="empty-state">ยังไม่มีโค้ด</p>'}
        </div>

        <form class="promo-code-form is-hidden" data-promo-code-form>
          <input type="hidden" name="id" value="" />
          <div class="promo-form-grid">
            <label>
              <span>โค้ด</span>
              <input name="code" class="auth-input" required placeholder="SALE10" />
            </label>
            <label>
              <span>ประเภท</span>
              <select name="type" class="auth-input">
                <option value="percent">เปอร์เซ็นต์</option>
                <option value="fixed">บาท (คงที่)</option>
              </select>
            </label>
            <label>
              <span>มูลค่า</span>
              <input name="value" type="number" class="auth-input" min="1" required />
            </label>
            <label>
              <span>ยอดขั้นต่ำ (฿)</span>
              <input name="minSubtotal" type="number" class="auth-input" min="0" value="0" />
            </label>
            <label>
              <span>จำกัดครั้ง (0 = ไม่จำกัด)</span>
              <input name="maxUses" type="number" class="auth-input" min="0" value="0" />
            </label>
            <label>
              <span>เริ่ม</span>
              <input name="startsAt" type="datetime-local" class="auth-input" />
            </label>
            <label>
              <span>สิ้นสุด</span>
              <input name="endsAt" type="datetime-local" class="auth-input" />
            </label>
            <label class="admin-check">
              <input type="checkbox" name="active" checked />
              เปิดใช้งาน
            </label>
          </div>
          <div class="promo-form-actions">
            <button type="submit" class="btn-yellow">บันทึกโค้ด</button>
            <button type="button" class="ghost" data-cancel-promo-form>ยกเลิก</button>
          </div>
        </form>
      </article>
    </section>`;
}

export function bindAdminPromotionsPanel(outlet, onRefresh) {
  outlet.querySelector('[data-save-promo-settings]')?.addEventListener('click', () => {
    savePromotionSettings({
      autoCalcFromOldPrice: outlet.querySelector('[data-setting-auto-calc]')?.checked ?? true,
      showCatalogDiscountPercent: outlet.querySelector('[data-setting-show-pct]')?.checked ?? true,
    });
    showToast('บันทึกตั้งค่าโปรโมชันแล้ว', 'ok');
  });

  outlet.querySelector('[data-store-sale-form]')?.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(e.target);
    saveStoreSale({
      active: data.get('active') === 'on',
      label: data.get('label')?.toString() ?? 'ลดทั้งร้าน',
      percent: Number(data.get('percent')) || 0,
      startsAt: fromDatetimeLocal(data.get('startsAt')?.toString()),
      endsAt: fromDatetimeLocal(data.get('endsAt')?.toString()),
    });
    showToast('บันทึกลดทั้งร้านแล้ว', 'ok');
    onRefresh?.();
  });

  const form = outlet.querySelector('[data-promo-code-form]');
  const openBtn = outlet.querySelector('[data-open-promo-form]');

  openBtn?.addEventListener('click', () => {
    form?.reset();
    form?.querySelector('[name="id"]')?.setAttribute('value', '');
    form?.classList.remove('is-hidden');
  });

  outlet.querySelector('[data-cancel-promo-form]')?.addEventListener('click', () => {
    form?.classList.add('is-hidden');
  });

  form?.addEventListener('submit', e => {
    e.preventDefault();
    const data = new FormData(form);
    const result = upsertPromoCode({
      id: data.get('id')?.toString() || undefined,
      code: data.get('code')?.toString(),
      type: data.get('type')?.toString(),
      value: data.get('value'),
      minSubtotal: data.get('minSubtotal'),
      maxUses: data.get('maxUses'),
      startsAt: fromDatetimeLocal(data.get('startsAt')?.toString()),
      endsAt: fromDatetimeLocal(data.get('endsAt')?.toString()),
      active: data.get('active') === 'on',
    });
    if (!result.ok) {
      showToast(result.error, 'error');
      return;
    }
    showToast('บันทึกโค้ดแล้ว', 'ok');
    form.classList.add('is-hidden');
    onRefresh?.();
  });

  outlet.querySelectorAll('[data-edit-promo]').forEach(btn => {
    btn.addEventListener('click', () => {
      const promo = getPromoCodes().find(c => c.id === btn.dataset.editPromo);
      if (!promo || !form) return;
      form.classList.remove('is-hidden');
      form.querySelector('[name="id"]').value = promo.id;
      form.querySelector('[name="code"]').value = promo.code;
      form.querySelector('[name="type"]').value = promo.type;
      form.querySelector('[name="value"]').value = String(promo.value);
      form.querySelector('[name="minSubtotal"]').value = String(promo.minSubtotal);
      form.querySelector('[name="maxUses"]').value = String(promo.maxUses);
      form.querySelector('[name="startsAt"]').value = toDatetimeLocal(promo.startsAt);
      form.querySelector('[name="endsAt"]').value = toDatetimeLocal(promo.endsAt);
      form.querySelector('[name="active"]').checked = promo.active;
    });
  });

  outlet.querySelectorAll('[data-delete-promo]').forEach(btn => {
    btn.addEventListener('click', () => {
      deletePromoCode(btn.dataset.deletePromo);
      showToast('ลบโค้ดแล้ว', 'ok');
      onRefresh?.();
    });
  });
}
