import { fetchProducts } from '../api/products.js';
import { productCardHtml, bindAddToCart } from '../components/product-card.js';

let catalogState = { category: 'all', search: '' };

export function getCatalogState() {
  return { ...catalogState };
}

export function setCatalogState(patch) {
  catalogState = { ...catalogState, ...patch };
}

const tabLabel = { all: 'ทั้งหมด', gamepass: 'Game Pass', account: 'บัญชี', item: 'ไอเท็ม', bundle: 'แพ็ก' };

export async function renderProducts(outlet, { cart }) {
  const products = await fetchProducts();
  const filtered = products.filter(product => {
    const matchCategory = catalogState.category === 'all' || product.category === catalogState.category;
    const matchSearch = `${product.title} ${product.categoryLabel}`
      .toLowerCase()
      .includes(catalogState.search.toLowerCase());
    return matchCategory && matchSearch;
  });

  outlet.innerHTML = `
    <section class="block reveal">
      <h2 class="block-title">สินค้าทั้งหมด</h2>
      <div class="filter-chips" data-product-tabs>
        ${['all', 'gamepass', 'account', 'item', 'bundle']
          .map(
            cat => `
          <button type="button" class="chip ${catalogState.category === cat ? 'active' : ''}" data-category="${cat}">
            ${tabLabel[cat]}
          </button>`
          )
          .join('')}
      </div>
      <div class="product-row ${filtered.length ? '' : 'is-empty'}">
        ${filtered.length ? filtered.map(productCardHtml).join('') : '<p class="empty-state">ไม่พบสินค้า</p>'}
      </div>
    </section>
  `;

  outlet.querySelector('[data-product-tabs]')?.addEventListener('click', event => {
    const tab = event.target.closest('[data-category]');
    if (!tab) return;
    catalogState.category = tab.dataset.category;
    renderProducts(outlet, { cart });
  });

  bindAddToCart(outlet, cart);
  return products;
}
