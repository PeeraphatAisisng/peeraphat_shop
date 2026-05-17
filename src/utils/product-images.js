import { getProductMockup } from '../data/product-mockups.js';

export const MAX_PRODUCT_IMAGES = 10;

/** @param {import('../data/products.js').products[0] | Record<string, unknown>} product */
export function getProductImages(product) {
  if (!product) return [];
  if (Array.isArray(product.images) && product.images.length) {
    return product.images.filter(Boolean).slice(0, MAX_PRODUCT_IMAGES);
  }
  if (typeof product.image === 'string' && product.image.trim()) {
    return [product.image.trim()];
  }
  const mockup = getProductMockup(product);
  return mockup ? [mockup] : [];
}

/** @param {string} product */
export function getProductCover(product) {
  return getProductImages(product)[0] ?? '';
}

/** @param {unknown} input */
export function normalizeProductImages(input) {
  const list = [];

  if (Array.isArray(input?.images)) {
    for (const src of input.images) {
      const trimmed = typeof src === 'string' ? src.trim() : '';
      if (trimmed) list.push(trimmed);
    }
  } else if (typeof input?.images === 'string' && input.images.trim()) {
    try {
      const parsed = JSON.parse(input.images);
      if (Array.isArray(parsed)) {
        return normalizeProductImages({ images: parsed });
      }
    } catch {
      /* single string fallback */
    }
  }

  if (!list.length && typeof input?.image === 'string' && input.image.trim()) {
    list.push(input.image.trim());
  }

  return list.slice(0, MAX_PRODUCT_IMAGES);
}
