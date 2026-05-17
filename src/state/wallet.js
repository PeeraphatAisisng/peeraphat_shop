const STORAGE_KEY = 'novastock_wallet_v1';
const MIN_TOPUP = 10;
const MAX_TOPUP = 10000;

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { balances: {}, topups: [], purchases: [] };
    const data = JSON.parse(raw);
    return {
      balances: data.balances ?? {},
      topups: Array.isArray(data.topups) ? data.topups : [],
      purchases: Array.isArray(data.purchases) ? data.purchases : [],
    };
  } catch {
    return { balances: {}, topups: [], purchases: [] };
  }
}

function saveStore(store) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  notify();
  broadcastWalletStorage();
}

function notify() {
  window.dispatchEvent(new Event('wallet-change'));
}

function broadcastWalletStorage() {
  try {
    window.dispatchEvent(
      new StorageEvent('storage', {
        key: STORAGE_KEY,
        newValue: localStorage.getItem(STORAGE_KEY),
        storageArea: localStorage,
      })
    );
  } catch {
    /* Safari บางเวอร์ชัน */
  }
}

export { MIN_TOPUP, MAX_TOPUP };

export function getBalance(userId) {
  if (!userId) return 0;
  const store = loadStore();
  return store.balances[userId] ?? 0;
}

/** ตั้งยอดเครดิตโดยตรง (แอดมิน) */
export function setBalance(userId, amount, options = {}) {
  const value = Math.max(0, Math.round(Number(amount)));
  if (!userId || Number.isNaN(value)) {
    return { ok: false, error: 'กรอกยอดเครดิตเป็นตัวเลข' };
  }

  const store = loadStore();
  const previous = store.balances[userId] ?? 0;
  store.balances[userId] = value;

  if (options.log !== false) {
    const delta = value - previous;
    if (delta !== 0) {
      store.topups.unshift({
        id: `ADM${Date.now()}`,
        userId,
        amount: delta,
        status: 'completed',
        method: 'admin',
        note: options.note ?? 'ปรับโดยแอดมิน',
        createdAt: new Date().toISOString(),
      });
    }
  }

  saveStore(store);
  return { ok: true, balance: value, previous };
}

export function getTopups(userId) {
  if (!userId) return [];
  return loadStore()
    .topups.filter(t => t.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function getPurchases(userId, filter = 'all') {
  if (!userId) return [];
  let list = loadStore().purchases.filter(p => p.userId === userId);
  if (filter === 'ordered') list = list.filter(p => p.status === 'ordered' || p.status === 'paid');
  else if (filter === 'pending') list = list.filter(p => p.status === 'pending');
  else if (filter === 'delivered') list = list.filter(p => p.status === 'delivered');
  return list.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function createTopup(userId, amount) {
  const value = Math.round(Number(amount));
  if (!userId || Number.isNaN(value) || value < MIN_TOPUP || value > MAX_TOPUP) {
    return { ok: false, error: `จำนวนเงินขั้นต่ำ ฿${MIN_TOPUP} - สูงสุด ฿${MAX_TOPUP.toLocaleString()}` };
  }

  const store = loadStore();
  const entry = {
    id: `T${Date.now()}`,
    userId,
    amount: value,
    status: 'completed',
    method: 'promptpay',
    createdAt: new Date().toISOString(),
  };
  store.topups.unshift(entry);
  store.balances[userId] = (store.balances[userId] ?? 0) + value;
  saveStore(store);
  return { ok: true, entry, balance: store.balances[userId] };
}

export function addPurchases(userId, items, orderMeta = {}) {
  if (!userId || !items?.length) return;

  const store = loadStore();
  const baseId = orderMeta.orderId ?? `ORD-${Date.now()}`;

  items.forEach((item, index) => {
    const key = generateDeliveryKey();
    store.purchases.unshift({
      id: `${baseId}-${index + 1}`,
      orderId: baseId,
      userId,
      productTitle: item.title,
      productCategory: item.categoryLabel ?? item.category ?? 'สินค้า',
      qty: item.qty ?? 1,
      price: item.price ?? item.lineTotal ?? 0,
      status: 'pending',
      deliveryKey: key,
      howToUse: 'https://novastock.app/help',
      createdAt: orderMeta.createdAt ?? new Date().toISOString(),
    });
  });

  saveStore(store);
}

/** จำลองจัดส่งสำเร็จสำหรับ demo */
export function markPurchaseDelivered(purchaseId, userId) {
  return updatePurchaseStatus(purchaseId, userId, 'delivered');
}

/** แอดมินอัปเดตสถานะรายการในคลังสมาชิก */
export function updatePurchaseStatus(purchaseId, userId, status) {
  const allowed = ['pending', 'delivered', 'ordered', 'paid'];
  if (!allowed.includes(status)) return null;

  const store = loadStore();
  const idx = store.purchases.findIndex(p => p.id === purchaseId && p.userId === userId);
  if (idx === -1) return null;

  const patch = { status };
  if (status === 'delivered') patch.deliveredAt = new Date().toISOString();

  store.purchases[idx] = { ...store.purchases[idx], ...patch };
  saveStore(store);
  return store.purchases[idx];
}

function generateDeliveryKey() {
  const hex = crypto.randomUUID().replace(/-/g, '').slice(0, 16).toUpperCase();
  return `${hex.slice(0, 4)}-${hex.slice(4, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}`;
}

export function seedDemoPurchases(userId) {
  if (!userId) return;
  const existing = getPurchases(userId);
  if (existing.length) return;

  const store = loadStore();
  const demo = {
    id: 'ORD-DEMO-1',
    orderId: 'ORD-1435',
    userId,
    productTitle: 'Cursor AI Pro',
    productCategory: 'Game Pass',
    qty: 1,
    price: 359,
    status: 'delivered',
    deliveryKey: '550A-E72F-9B1C-4D8E',
    howToUse: 'https://novastock.app/help/cursor',
    createdAt: '2026-05-14T01:23:00Z',
    deliveredAt: '2026-05-14T02:10:00Z',
  };
  store.purchases.unshift(demo);
  if (store.balances[userId] == null) store.balances[userId] = 10;
  saveStore(store);
}
