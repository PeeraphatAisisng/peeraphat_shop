import { imgPerfAttrs } from '../utils/image.js';
import { productPriceHtml } from '../utils/price-display.js';
import { getProductImages } from '../utils/product-images.js';
import { icon } from './icons.js';

export function productDisplayTitle(product) {
  if (product.category === 'account' && product.meta?.accountUsername) {
    return `@${product.meta.accountUsername}`;
  }
  return product.title;
}

function productArtHtml(product) {
  const badge = product.badge ? `<span class="store-card-badge">${product.badge}</span>` : '';
  const images = getProductImages(product);
  const cover = images[0] ?? '';
  const countBadge =
    images.length > 1 ? `<span class="store-card-photo-count">${images.length} รูป</span>` : '';

  if (cover) {
    return `
      <a href="/product/${product.id}" class="store-card-art store-card-art--image" data-link>
        <img src="${cover}" alt="" class="store-card-img" ${imgPerfAttrs({ lazy: true })} />
        ${countBadge}
        ${badge}
      </a>`;
  }
  return `
      <a href="/product/${product.id}" class="store-card-art art-${product.accent}" data-link>
        ${badge}
      </a>`;
}

export function productCardHtml(product) {
  return `
    <article class="store-card">
      ${productArtHtml(product)}
      <div class="store-card-body">
        <h4 class="store-card-title"><a href="/product/${product.id}" data-link>${productDisplayTitle(product)}</a></h4>
        ${productPriceHtml(product)}
        <button type="button" class="btn-cart" data-add-cart="${product.id}">
          ${icon('cartBold', 'icon-cart')} เพิ่มลงตะกร้า
        </button>
      </div>
    </article>`;
}

export function bindAddToCart(root, cart) {
  root.querySelectorAll('[data-add-cart]').forEach(btn => {
    btn.addEventListener('click', e => {
      e.preventDefault();
      e.stopPropagation();
      cart.add(btn.dataset.addCart);
    });
  });
}
