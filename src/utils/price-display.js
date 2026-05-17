import { currency } from './currency.js';
import { getProductPricing } from './pricing.js';

export function productPriceHtml(product, { large = false } = {}) {
  const pricing = getProductPricing(product);
  const sizeClass = large ? ' large' : '';
  const pctBadge =
    pricing.discountPercent > 0
      ? `<span class="price-discount-badge">-${pricing.discountPercent}%</span>`
      : '';
  const oldPrice =
    pricing.listPrice > pricing.salePrice
      ? `<span class="price-old">${currency(pricing.listPrice)}</span>`
      : '';
  const storeHint = pricing.storeSaleLabel
    ? `<span class="price-store-hint">${pricing.storeSaleLabel}</span>`
    : '';

  return `
    <div class="store-card-price${sizeClass}">
      ${pctBadge}
      ${oldPrice}
      <span class="price-sale">${currency(pricing.salePrice)}</span>
      ${storeHint}
    </div>`;
}
