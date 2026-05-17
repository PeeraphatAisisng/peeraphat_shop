import { products as defaultProducts } from '../data/products.js';
import { getCategoryConfig } from '../config/product-form-schema.js';
import { normalizeProductImages } from '../utils/product-images.js';

const STORAGE_KEY = 'novastock_catalog_v1';

const categoryLabels = {
  gamepass: 'Game Pass',
  account: 'Account',
  item: 'Item',
  bundle: 'Bundle',
};

function loadRaw() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

export function loadCatalog() {
  return loadRaw() ?? defaultProducts.map(p => ({ ...p }));
}

function saveCatalog(list) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
}

function slugify(title) {
  return (
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || `sku-${Date.now()}`
  );
}

function buildMeta(category, input) {
  switch (category) {
    case 'account':
      return {
        accountUsername: input.accountUsername?.trim() ?? '',
        accountPassword: input.accountPassword ?? '',
        accountExtra: input.accountExtra?.trim() ?? '',
      };
    case 'gamepass':
      return {
        gameName: input.gameName?.trim() ?? '',
        passCode: input.passCode?.trim() ?? '',
      };
    case 'item':
      return {
        itemQty: Number(input.itemQty) || 1,
      };
    case 'bundle':
      return {
        bundleIncludes: input.bundleIncludes?.trim() ?? '',
      };
    default:
      return {};
  }
}

function buildDetails(category, input, meta) {
  const base = ['ส่งหลังชำระ'];
  switch (category) {
    case 'account':
      return [
        ...base,
        `บัญชี @${meta.accountUsername}`,
        meta.accountExtra ? 'มีข้อมูลสำรอง' : 'ส่ง login หลังชำระ',
      ];
    case 'gamepass':
      return [
        ...base,
        meta.gameName ? `เกม: ${meta.gameName}` : 'Game Pass ดิจิทัล',
        'ส่งโค้ดหรือลิงก์รับของ',
      ];
    case 'bundle': {
      const lines = meta.bundleIncludes
        ? meta.bundleIncludes.split('\n').filter(Boolean).slice(0, 3)
        : [];
      return [...base, ...(lines.length ? lines : ['แพ็กรวมหลายรายการ'])];
    }
    case 'item':
      return [...base, meta.itemQty > 1 ? `จำนวน ${meta.itemQty} ชิ้น/ชุด` : 'ไอเท็มดิจิทัล'];
    default:
      return [...base, 'สินค้าเพิ่มจาก admin'];
  }
}

function resolveTitle(category, input) {
  if (category === 'account') {
    return input.accountUsername?.trim() ?? '';
  }
  return input.title?.trim() ?? '';
}

function validateCategory(category, input) {
  if (category === 'account') {
    if (!input.accountUsername?.trim()) {
      return 'กรอก Username บัญชี';
    }
    if (!input.accountPassword) {
      return 'กรอก Password บัญชี';
    }
    return null;
  }
  if (!input.title?.trim()) {
    return 'กรอกชื่อสินค้า';
  }
  return null;
}

/**
 * POST /api/products — admin เพิ่มสินค้า
 */
export function addProduct(input) {
  const category = input.category || 'item';
  const validationError = validateCategory(category, input);
  if (validationError) {
    return { ok: false, error: validationError };
  }

  const title = resolveTitle(category, input);
  if (!title) {
    return { ok: false, error: 'กรอกชื่อสินค้า' };
  }

  const list = loadCatalog();
  const id = input.id?.trim() || slugify(title);
  if (list.some(p => p.id === id)) {
    return { ok: false, error: 'SKU ซ้ำ เปลี่ยนชื่อสินค้า' };
  }

  const catConfig = getCategoryConfig(category);
  const meta = buildMeta(category, input);
  const images = normalizeProductImages(input);

  const product = {
    id,
    title,
    category,
    categoryLabel: categoryLabels[category] ?? category,
    price: Number(input.price) || 0,
    oldPrice: Number(input.oldPrice) || Number(input.price) || 0,
    stock: Math.max(0, Number(input.stock) || 0),
    badge: input.badge?.trim() || 'New',
    description: input.description?.trim() || defaultDescription(category, meta),
    details: buildDetails(category, input, meta),
    accent: catConfig.accent || 'mint',
    meta,
    ...(images.length ? { images } : {}),
  };

  list.unshift(product);
  saveCatalog(list);
  return { ok: true, product };
}

function defaultDescription(category, meta) {
  if (category === 'account') {
    return `บัญชี Roblox @${meta.accountUsername}`;
  }
  if (category === 'gamepass' && meta.gameName) {
    return `Game Pass สำหรับ ${meta.gameName}`;
  }
  return '';
}

export function updateProductStock(id, stock) {
  const list = loadCatalog();
  const item = list.find(p => p.id === id);
  if (!item) return { ok: false, error: 'ไม่พบสินค้า' };
  item.stock = Math.max(0, Number(stock) || 0);
  saveCatalog(list);
  return { ok: true, product: item };
}

export function removeProduct(id) {
  const list = loadCatalog().filter(p => p.id !== id);
  saveCatalog(list);
  return { ok: true };
}

/** ตัดข้อมูลลับก่อนโชว์หน้าร้าน */
export function sanitizeProductForStore(product) {
  if (!product?.meta) return { ...product };
  const { accountPassword, passCode, ...safeMeta } = product.meta;
  return { ...product, meta: safeMeta };
}
