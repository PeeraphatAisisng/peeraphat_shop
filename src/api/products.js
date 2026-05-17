import { banners, categories } from '../data/products.js';
import {
  loadCatalog,
  addProduct,
  updateProductStock,
  removeProduct,
  sanitizeProductForStore,
} from '../state/product-store.js';
import { withMockLatency } from './client.js';

/**
 * GET /api/products — หน้าร้าน (ตัดรหัสลับ)
 */
export async function fetchProducts() {
  return withMockLatency(loadCatalog().map(p => sanitizeProductForStore({ ...p })));
}

/** GET /api/products — admin (ข้อมูลครบ) */
export async function fetchProductsAdmin() {
  return withMockLatency(loadCatalog().map(p => ({ ...p })));
}

export async function createProduct(input) {
  return withMockLatency(addProduct(input));
}

export async function patchProductStock(id, stock) {
  return withMockLatency(updateProductStock(id, stock));
}

export async function deleteProduct(id) {
  return withMockLatency(removeProduct(id));
}

export async function fetchProductById(id) {
  const list = await fetchProducts();
  return list.find(item => item.id === id) ?? null;
}

export async function fetchCategories() {
  return withMockLatency([...categories]);
}

export async function fetchBanners() {
  return withMockLatency([...banners]);
}
