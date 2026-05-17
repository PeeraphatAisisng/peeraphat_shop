import { resolveCartLines } from '../utils/pricing.js';

const STORAGE_KEY = 'novastock_cart_v1';

function loadRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveRaw(items) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
}

export function createCartStore() {
  /** @type {{ productId: string, qty: number }[]} */
  let items = loadRaw();
  const listeners = new Set();

  function notify() {
    listeners.forEach(fn => fn(items));
  }

  function persist() {
    saveRaw(items);
    notify();
  }

  return {
    subscribe(fn) {
      listeners.add(fn);
      fn(items);
      return () => listeners.delete(fn);
    },

    getItems() {
      return items.map(entry => ({ ...entry }));
    },

    getCount() {
      return items.reduce((sum, entry) => sum + entry.qty, 0);
    },

    find(productId) {
      return items.find(entry => entry.productId === productId);
    },

    add(productId, qty = 1) {
      const existing = items.find(entry => entry.productId === productId);
      if (existing) existing.qty += qty;
      else items.push({ productId, qty });
      persist();
    },

    setQty(productId, qty) {
      if (qty <= 0) {
        items = items.filter(entry => entry.productId !== productId);
      } else {
        const existing = items.find(entry => entry.productId === productId);
        if (existing) existing.qty = qty;
        else items.push({ productId, qty });
      }
      persist();
    },

    remove(productId) {
      items = items.filter(entry => entry.productId !== productId);
      persist();
    },

    clear() {
      items = [];
      persist();
    },

    resolve(products) {
      return resolveCartLines(products, items);
    },

    getSubtotal(products) {
      return this.resolve(products).reduce((sum, line) => sum + line.lineTotal, 0);
    },
  };
}
