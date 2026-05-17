const STORAGE_KEY = 'novastock_promotions_v1';

const defaultState = {
  settings: {
    /** คำนวณ price จาก oldPrice เมื่อกรอก % ในฟอร์มสินค้า */
    autoCalcFromOldPrice: true,
    /** แสดง % ลดจาก oldPrice บนการ์ดสินค้า */
    showCatalogDiscountPercent: true,
  },
  storeSale: {
    active: true,
    label: 'ลดทั้งร้าน',
    percent: 5,
    startsAt: '2026-01-01T00:00:00',
    endsAt: '2027-12-31T23:59:59',
  },
  promoCodes: [
    {
      id: 'promo_sale10',
      code: 'SALE10',
      type: 'percent',
      value: 10,
      minSubtotal: 0,
      startsAt: '2026-01-01T00:00:00',
      endsAt: '2027-12-31T23:59:59',
      active: true,
      maxUses: 0,
      usedCount: 0,
    },
    {
      id: 'promo_save50',
      code: 'SAVE50',
      type: 'fixed',
      value: 50,
      minSubtotal: 200,
      startsAt: '2026-01-01T00:00:00',
      endsAt: '2027-12-31T23:59:59',
      active: true,
      maxUses: 0,
      usedCount: 0,
    },
    {
      id: 'promo_flash20',
      code: 'FLASH20',
      type: 'percent',
      value: 20,
      minSubtotal: 300,
      startsAt: '2026-01-01T00:00:00',
      endsAt: '2027-12-31T23:59:59',
      active: true,
      maxUses: 100,
      usedCount: 0,
    },
  ],
};

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(defaultState);
    const data = JSON.parse(raw);
    return {
      settings: { ...defaultState.settings, ...data.settings },
      storeSale: { ...defaultState.storeSale, ...data.storeSale },
      promoCodes: Array.isArray(data.promoCodes) ? data.promoCodes : defaultState.promoCodes,
    };
  } catch {
    return structuredClone(defaultState);
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  window.dispatchEvent(new Event('promotions-change'));
}

export function getPromotionSettings() {
  return loadState().settings;
}

export function getStoreSale() {
  return loadState().storeSale;
}

export function getPromoCodes() {
  return loadState().promoCodes.map(c => ({ ...c }));
}

export function savePromotionSettings(patch) {
  const state = loadState();
  state.settings = { ...state.settings, ...patch };
  saveState(state);
  return state.settings;
}

export function saveStoreSale(patch) {
  const state = loadState();
  state.storeSale = { ...state.storeSale, ...patch };
  saveState(state);
  return state.storeSale;
}

export function upsertPromoCode(entry) {
  const state = loadState();
  const code = entry.code?.trim().toUpperCase();
  if (!code) return { ok: false, error: 'กรอกโค้ด' };

  const payload = {
    id: entry.id || `promo_${Date.now()}`,
    code,
    type: entry.type === 'fixed' ? 'fixed' : 'percent',
    value: Math.max(0, Number(entry.value) || 0),
    minSubtotal: Math.max(0, Number(entry.minSubtotal) || 0),
    startsAt: entry.startsAt || null,
    endsAt: entry.endsAt || null,
    active: entry.active !== false,
    maxUses: Math.max(0, Number(entry.maxUses) || 0),
    usedCount: Number(entry.usedCount) || 0,
  };

  const idx = state.promoCodes.findIndex(c => c.id === payload.id);
  if (idx >= 0) state.promoCodes[idx] = { ...state.promoCodes[idx], ...payload };
  else {
    if (state.promoCodes.some(c => c.code === code)) {
      return { ok: false, error: 'โค้ดนี้มีแล้ว' };
    }
    state.promoCodes.unshift(payload);
  }
  saveState(state);
  return { ok: true, promo: payload };
}

export function deletePromoCode(id) {
  const state = loadState();
  state.promoCodes = state.promoCodes.filter(c => c.id !== id);
  saveState(state);
}

export function isWithinRange(startsAt, endsAt, now = Date.now()) {
  const start = startsAt ? new Date(startsAt).getTime() : 0;
  const end = endsAt ? new Date(endsAt).getTime() : Infinity;
  return now >= start && now <= end;
}

export function getActiveStoreSale(now = Date.now()) {
  const sale = getStoreSale();
  if (!sale.active) return null;
  if (!isWithinRange(sale.startsAt, sale.endsAt, now)) return null;
  if (!sale.percent || sale.percent <= 0) return null;
  return sale;
}

export function findPromoCode(code, now = Date.now()) {
  const normalized = code?.trim().toUpperCase();
  if (!normalized) return null;
  const state = loadState();
  const promo = state.promoCodes.find(c => c.code === normalized);
  if (!promo || !promo.active) return null;
  if (!isWithinRange(promo.startsAt, promo.endsAt, now)) return null;
  if (promo.maxUses > 0 && promo.usedCount >= promo.maxUses) return null;
  return promo;
}

export function validatePromoCode(code, subtotal) {
  const promo = findPromoCode(code);
  if (!promo) return { ok: false, error: 'โค้ดไม่ถูกต้องหรือหมดอายุ' };
  if (subtotal < promo.minSubtotal) {
    return {
      ok: false,
      error: `ยอดขั้นต่ำ ${promo.minSubtotal} บาท (ตอนนี้ ${subtotal})`,
    };
  }
  return { ok: true, promo };
}

export function computePromoDiscount(promo, subtotal) {
  if (!promo || subtotal <= 0) return 0;
  if (promo.type === 'fixed') return Math.min(subtotal, Math.round(promo.value));
  return Math.round((subtotal * promo.value) / 100);
}

export function recordPromoUse(code) {
  const state = loadState();
  const normalized = code?.trim().toUpperCase();
  const promo = state.promoCodes.find(c => c.code === normalized);
  if (!promo) return;
  promo.usedCount = (promo.usedCount || 0) + 1;
  saveState(state);
}

/** คำนวณราคาขายจากราคาเดิม + % ลด */
export function priceFromOldPrice(oldPrice, discountPercent) {
  const old = Math.max(0, Number(oldPrice) || 0);
  const pct = Math.min(99, Math.max(0, Number(discountPercent) || 0));
  return Math.max(0, Math.round(old * (1 - pct / 100)));
}

export function catalogDiscountPercent(oldPrice, salePrice) {
  const old = Number(oldPrice) || 0;
  const sale = Number(salePrice) || 0;
  if (old <= sale || old <= 0) return 0;
  return Math.round(((old - sale) / old) * 100);
}

export function seedPromotions() {
  if (localStorage.getItem(STORAGE_KEY)) return;
  saveState(structuredClone(defaultState));
}
