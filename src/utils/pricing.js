import {
  catalogDiscountPercent,
  computePromoDiscount,
  findPromoCode,
  getActiveStoreSale,
  getPromotionSettings,
  validatePromoCode,
} from '../state/promotions.js';

/**
 * ราคาต่อหน่วยหลังโปรโมชันระดับสินค้า (ยังไม่รวมโค้ดตะกร้า)
 */
export function getProductPricing(product, now = Date.now()) {
  const listPrice = Math.max(Number(product.oldPrice) || 0, Number(product.price) || 0);
  let basePrice = Math.max(0, Number(product.price) || 0);
  let storeDiscount = 0;
  let storeSaleLabel = '';

  const storeSale = getActiveStoreSale(now);
  if (storeSale) {
    storeDiscount = Math.round((basePrice * storeSale.percent) / 100);
    basePrice = Math.max(0, basePrice - storeDiscount);
    storeSaleLabel = storeSale.label || `ลดทั้งร้าน ${storeSale.percent}%`;
  }

  const salePrice = basePrice;
  const settings = getPromotionSettings();
  const discountPercent =
    settings.showCatalogDiscountPercent && listPrice > salePrice
      ? catalogDiscountPercent(listPrice, salePrice)
      : 0;

  return {
    listPrice,
    salePrice,
    storeDiscount,
    storeSaleLabel,
    discountPercent,
    catalogSavings: Math.max(0, listPrice - salePrice),
  };
}

/**
 * @param {import('../data/products.js').products[0][]} products
 * @param {{ productId: string, qty: number }[]} cartItems
 */
export function resolveCartLines(products, cartItems) {
  return cartItems
    .map(entry => {
      const product = products.find(p => p.id === entry.productId);
      if (!product) return null;
      const pricing = getProductPricing(product);
      const qty = entry.qty;
      return {
        ...product,
        qty,
        unitPrice: pricing.salePrice,
        listPrice: pricing.listPrice,
        lineTotal: pricing.salePrice * qty,
        lineListTotal: pricing.listPrice * qty,
        lineSavings: pricing.catalogSavings * qty,
        discountPercent: pricing.discountPercent,
        storeSaleLabel: pricing.storeSaleLabel,
      };
    })
    .filter(Boolean);
}

export function calculateOrderTotals(lines, promoCode = '', shippingFee = 25) {
  const subtotalBeforePromo = lines.reduce((sum, l) => sum + l.lineTotal, 0);
  const catalogSavings = lines.reduce((sum, l) => sum + (l.lineSavings || 0), 0);
  const storeSale = getActiveStoreSale();

  let promo = null;
  let promoDiscount = 0;
  let promoError = null;

  if (promoCode?.trim()) {
    const check = validatePromoCode(promoCode, subtotalBeforePromo);
    if (check.ok) {
      promo = check.promo;
      promoDiscount = computePromoDiscount(promo, subtotalBeforePromo);
    } else {
      promoError = check.error;
    }
  }

  const subtotal = Math.max(0, subtotalBeforePromo - promoDiscount);
  const total = subtotal + (lines.length ? shippingFee : 0);

  return {
    subtotalBeforePromo,
    catalogSavings,
    storeSale,
    promo,
    promoDiscount,
    promoError,
    promoLabel: promo
      ? promo.type === 'percent'
        ? `โค้ด ${promo.code} (-${promo.value}%)`
        : `โค้ด ${promo.code} (-${promo.value}฿)`
      : '',
    subtotal,
    shippingFee: lines.length ? shippingFee : 0,
    total,
  };
}

export function getActivePromoBanner() {
  const storeSale = getActiveStoreSale();
  if (!storeSale) return null;
  return {
    text: `${storeSale.label || 'โปรโมชัน'} ลด ${storeSale.percent}% ทุกชิ้น`,
    percent: storeSale.percent,
  };
}
