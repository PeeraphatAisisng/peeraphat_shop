import { isCustomerLoggedIn } from '../state/customer-auth.js';
import { fetchProductById, fetchProducts } from '../api/products.js';
import { loginUrl } from '../utils/customer-guard.js';
import { productCardHtml, bindAddToCart } from '../components/product-card.js';
import { productGalleryHtml, bindProductGallery } from '../components/product-gallery.js';
import { productPriceHtml } from '../utils/price-display.js';

export async function renderProductDetail(outlet, { id }, { cart, navigate }) {
  const product = await fetchProductById(id);

  if (!product) {
    outlet.innerHTML = `
      <section class="block glass reveal">
        <h2>ไม่พบสินค้า</h2>
        <a href="/products" class="btn-yellow" data-link>กลับ</a>
      </section>`;
    return;
  }

  const all = await fetchProducts();
  const related = all.filter(p => p.category === product.category && p.id !== product.id).slice(0, 4);

  outlet.innerHTML = `
    <section class="block reveal">
      <nav class="breadcrumb">
        <a href="/products" data-link>สินค้า</a> / <span>${product.title}</span>
      </nav>
      <article class="product-detail-page">
        ${productGalleryHtml(product)}
        <div class="product-detail-info">
          <span class="pill-cat">${product.categoryLabel}</span>
          <h1>${product.category === 'account' && product.meta?.accountUsername ? `@${product.meta.accountUsername}` : product.title}</h1>
          ${productPriceHtml(product, { large: true })}
          <p class="stock-line ${product.stock > 3 ? 'in' : 'limited'}">คงเหลือ ${product.stock}</p>
          <ul class="detail-bullets">
            ${product.details.slice(0, 3).map(d => `<li>${d}</li>`).join('')}
          </ul>
          <div class="product-detail-actions">
            <div class="qty-control">
              <button type="button" data-qty-minus>−</button>
              <input type="number" min="1" max="${product.stock}" value="1" data-qty-input />
              <button type="button" data-qty-plus>+</button>
            </div>
            <button type="button" class="btn-yellow" data-add-cart-one>เพิ่มลงตะกร้า</button>
          </div>
        </div>
      </article>
    </section>
    ${
      related.length
        ? `
    <section class="block reveal">
      <h2 class="block-title">ใกล้เคียง</h2>
      <div class="product-row">${related.map(productCardHtml).join('')}</div>
    </section>`
        : ''
    }
  `;

  const qtyInput = outlet.querySelector('[data-qty-input]');
  const clampQty = () => {
    let val = Number(qtyInput.value) || 1;
    val = Math.max(1, Math.min(product.stock, val));
    qtyInput.value = String(val);
    return val;
  };

  outlet.querySelector('[data-qty-minus]')?.addEventListener('click', () => {
    qtyInput.value = String(Math.max(1, Number(qtyInput.value) - 1));
  });
  outlet.querySelector('[data-qty-plus]')?.addEventListener('click', () => {
    qtyInput.value = String(Math.min(product.stock, Number(qtyInput.value) + 1));
  });

  outlet.querySelector('[data-add-cart-one]')?.addEventListener('click', () => {
    cart.add(product.id, clampQty());
    if (!isCustomerLoggedIn()) {
      navigate(loginUrl('/checkout'));
      return;
    }
    navigate('/checkout');
  });

  bindProductGallery(outlet, product);
  bindAddToCart(outlet, cart);
}
