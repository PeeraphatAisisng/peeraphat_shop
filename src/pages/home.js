import { fetchProducts } from '../api/products.js';
import { productCardHtml, bindAddToCart } from '../components/product-card.js';
import { productCarouselHtml, bindProductCarousel } from '../components/product-carousel.js';
import { icon } from '../components/icons.js';
import { categoryMockups } from '../data/home-images.js';
import { heroMockup } from '../data/product-mockups.js';
import { imgPerfAttrs } from '../utils/image.js';
import { setCatalogState } from './products.js';

function pickNewProducts(products) {
  const tagged = products.filter(p => /new|hot|best/i.test(p.badge ?? ''));
  const rest = products.filter(p => !tagged.includes(p));
  return [...tagged, ...rest].slice(0, 12);
}

export async function renderHome(outlet, ctx) {
  const products = await fetchProducts();
  const featured = pickNewProducts(products);

  const categoryHtml = categoryMockups
    .map(
      c => `
      <a href="/products" class="category-tile category-tile--photo" data-link data-category-jump="${c.id}">
        <img class="category-tile-img" src="${c.image}" alt="${c.label}" loading="lazy" />
        <span class="category-tile-overlay" aria-hidden="true"></span>
        <span class="category-icon">${icon(c.iconName, 'icon-xl')}</span>
        <strong>${c.label}</strong>
      </a>`
    )
    .join('');

  const carouselSlides = featured
    .map(p => `<div class="carousel-slide">${productCardHtml(p)}</div>`)
    .join('');

  outlet.innerHTML = `
    <section class="mega-hero mega-hero--photo reveal">
      <img class="mega-hero-bg" src="${heroMockup}" alt="" ${imgPerfAttrs({ lazy: false, priority: true })} />
      <div class="mega-hero-glow"></div>
      <div class="mega-hero-inner">
        <p class="mega-tag">ROBLOX SHOP</p>
        <h1 class="mega-title">PEERAPHAT <span>SHOP</span></h1>
        <p class="mega-sub">ของแท้ ราคาดี ส่งไว</p>
        <div class="mega-brands" aria-hidden="true">
          <span>GP</span><span>ACC</span><span>ITEM</span><span>BUNDLE</span>
        </div>
        <a href="/products" class="btn-yellow mega-cta" data-link>ดูสินค้าทั้งหมด</a>
      </div>
    </section>

    <section class="block reveal">
      <h2 class="block-title">${icon('folder', 'icon-title')} หมวดหมู่แนะนำ</h2>
      <div class="category-grid anim-stagger">${categoryHtml}</div>
    </section>

    <section class="block reveal product-carousel-block">
      <div class="product-carousel-head">
        <h2 class="block-title"><span class="pill-new">ใหม่</span> สินค้าใหม่</h2>
        <a href="/products" class="ghost carousel-see-all" data-link>ดูทั้งหมด</a>
      </div>
      ${featured.length ? productCarouselHtml(carouselSlides) : '<p class="empty-state">ยังไม่มีสินค้า</p>'}
    </section>

    <section class="block reveal trust-block">
      <p class="trust-eyebrow">ทำไมต้องเรา</p>
      <h2 class="block-title center">ทำไมต้องซื้อกับเรา</h2>
      <div class="trust-grid anim-stagger">
        <article class="trust-card">
          <div class="trust-art">${icon('shield', 'icon-trust')}</div>
          <h3>ปลอดภัย 100%</h3>
          <p>ระบบตรวจออเดอร์</p>
        </article>
        <article class="trust-card">
          <div class="trust-art">${icon('zap', 'icon-trust')}</div>
          <h3>ส่งทันที</h3>
          <p>หลังชำระเงิน</p>
        </article>
        <article class="trust-card">
          <div class="trust-art">${icon('message', 'icon-trust')}</div>
          <h3>บริการ 24/7</h3>
          <p>ทีมแอดมินพร้อม</p>
        </article>
      </div>
    </section>
  `;

  outlet.querySelectorAll('[data-category-jump]').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      setCatalogState({ category: link.dataset.categoryJump });
      ctx.navigate('/products');
    });
  });

  bindAddToCart(outlet, ctx.cart);

  const cleanupCarousel = bindProductCarousel(outlet);
  return () => cleanupCarousel();
}
