import { icon } from './icons.js';
import { imgPerfAttrs } from '../utils/image.js';
import { getProductImages } from '../utils/product-images.js';

const lightboxState = { images: [], index: 0 };

/**
 * @param {import('../data/products.js').products[0]} product
 */
export function productGalleryHtml(product) {
  const images = getProductImages(product);
  const accent = product.accent || 'mint';

  if (!images.length) {
    return `
      <div class="product-detail-visual art-${accent}">
        <span class="store-card-badge">${product.badge ?? ''}</span>
      </div>`;
  }

  if (images.length === 1) {
    return `
      <div class="product-gallery product-gallery--single" data-product-gallery>
        <div class="gallery-stage">
          <button type="button" class="gallery-zoom" data-gallery-zoom aria-label="ขยายรูป">
            <img src="${images[0]}" alt="" class="gallery-main-img" data-gallery-main ${imgPerfAttrs({ lazy: false, priority: true })} />
          </button>
          <span class="store-card-badge">${product.badge ?? ''}</span>
        </div>
      </div>`;
  }

  const thumbs = images
    .map(
      (src, i) => `
        <button
          type="button"
          class="gallery-thumb${i === 0 ? ' is-active' : ''}"
          data-gallery-thumb="${i}"
          aria-label="รูปที่ ${i + 1}"
          aria-current="${i === 0 ? 'true' : 'false'}"
        >
          <img src="${src}" alt="" ${imgPerfAttrs({ lazy: true })} />
        </button>`
    )
    .join('');

  return `
    <div class="product-gallery" data-product-gallery data-gallery-count="${images.length}" tabindex="0">
      <div class="gallery-stage">
        <button type="button" class="gallery-nav gallery-prev" data-gallery-prev aria-label="รูปก่อนหน้า">
          ${icon('chevronLeft', 'icon-sm')}
        </button>

        <button type="button" class="gallery-main" data-gallery-zoom aria-label="ขยายรูป">
          <img src="${images[0]}" alt="" class="gallery-main-img" data-gallery-main loading="eager" />
        </button>

        <button type="button" class="gallery-nav gallery-next" data-gallery-next aria-label="รูปถัดไป">
          ${icon('chevronRight', 'icon-sm')}
        </button>

        <span class="gallery-counter" data-gallery-counter>1 / ${images.length}</span>
        <span class="store-card-badge">${product.badge ?? ''}</span>
      </div>

      <div class="gallery-thumbs-track" data-gallery-thumbs>
        <div class="gallery-thumbs-inner">
          ${thumbs}
        </div>
      </div>
    </div>`;
}

function ensureLightbox() {
  let box = document.querySelector('[data-gallery-lightbox]');
  if (box) return box;

  box = document.createElement('div');
  box.className = 'gallery-lightbox is-hidden';
  box.dataset.galleryLightbox = '';
  box.setAttribute('role', 'dialog');
  box.setAttribute('aria-modal', 'true');
  box.setAttribute('aria-label', 'ดูรูปขยาย');
  box.innerHTML = `
    <button type="button" class="gallery-lightbox-backdrop" data-lightbox-close aria-label="ปิด"></button>
    <div class="gallery-lightbox-panel">
      <button type="button" class="gallery-lightbox-close" data-lightbox-close aria-label="ปิด">
        ${icon('x', 'icon-sm')}
      </button>
      <img alt="" data-lightbox-img />
      <div class="gallery-lightbox-nav">
        <button type="button" data-lightbox-prev aria-label="ก่อนหน้า">${icon('chevronLeft')}</button>
        <span data-lightbox-counter></span>
        <button type="button" data-lightbox-next aria-label="ถัดไป">${icon('chevronRight')}</button>
      </div>
    </div>
  `;
  document.body.appendChild(box);
  return box;
}

function bindLightboxOnce() {
  const box = ensureLightbox();
  if (box.dataset.bound) return;

  const img = box.querySelector('[data-lightbox-img]');
  const counter = box.querySelector('[data-lightbox-counter]');
  const prev = box.querySelector('[data-lightbox-prev]');
  const next = box.querySelector('[data-lightbox-next]');

  function render() {
    const { images, index } = lightboxState;
    if (!img) return;
    img.src = images[index] ?? '';
    if (counter) counter.textContent = `${index + 1} / ${images.length}`;
    prev?.toggleAttribute('disabled', images.length <= 1);
    next?.toggleAttribute('disabled', images.length <= 1);
  }

  function step(delta) {
    const { images } = lightboxState;
    lightboxState.index = (lightboxState.index + delta + images.length) % images.length;
    render();
  }

  box.dataset.bound = 'true';
  box.querySelectorAll('[data-lightbox-close]').forEach(btn => {
    btn.addEventListener('click', () => {
      box.classList.add('is-hidden');
      document.body.classList.remove('gallery-lightbox-open');
    });
  });
  prev?.addEventListener('click', () => step(-1));
  next?.addEventListener('click', () => step(1));
  document.addEventListener('keydown', e => {
    if (box.classList.contains('is-hidden')) return;
    if (e.key === 'Escape') {
      box.classList.add('is-hidden');
      document.body.classList.remove('gallery-lightbox-open');
    }
    if (e.key === 'ArrowLeft') step(-1);
    if (e.key === 'ArrowRight') step(1);
  });
}

function openLightbox(images, at) {
  bindLightboxOnce();
  const box = ensureLightbox();
  lightboxState.images = images;
  lightboxState.index = at;
  const img = box.querySelector('[data-lightbox-img]');
  const counter = box.querySelector('[data-lightbox-counter]');
  if (img) img.src = images[at] ?? '';
  if (counter) counter.textContent = `${at + 1} / ${images.length}`;
  box.classList.remove('is-hidden');
  document.body.classList.add('gallery-lightbox-open');
}

/**
 * @param {HTMLElement} root
 * @param {import('../data/products.js').products[0]} product
 */
export function bindProductGallery(root, product) {
  const gallery = root.querySelector('[data-product-gallery]');
  if (!gallery) return;

  const images = getProductImages(product);
  if (!images.length) return;

  gallery.querySelectorAll('[data-gallery-zoom]').forEach(btn => {
    btn.addEventListener('click', () => {
      const idx = Number(gallery.dataset.galleryIndex ?? 0);
      openLightbox(images, idx);
    });
  });

  if (images.length === 1) return;

  const main = gallery.querySelector('[data-gallery-main]');
  const counter = gallery.querySelector('[data-gallery-counter]');
  const thumbs = [...gallery.querySelectorAll('[data-gallery-thumb]')];
  let index = 0;

  function setIndex(next) {
    index = (next + images.length) % images.length;
    gallery.dataset.galleryIndex = String(index);

    if (main) {
      main.classList.add('is-changing');
      main.src = images[index];
      window.setTimeout(() => main.classList.remove('is-changing'), 220);
    }
    if (counter) counter.textContent = `${index + 1} / ${images.length}`;

    thumbs.forEach((btn, i) => {
      const active = i === index;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'true' : 'false');
      if (active) btn.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
    });
  }

  gallery.querySelector('[data-gallery-prev]')?.addEventListener('click', () => setIndex(index - 1));
  gallery.querySelector('[data-gallery-next]')?.addEventListener('click', () => setIndex(index + 1));

  thumbs.forEach(btn => {
    btn.addEventListener('click', () => setIndex(Number(btn.dataset.galleryThumb)));
  });

  gallery.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft') setIndex(index - 1);
    if (e.key === 'ArrowRight') setIndex(index + 1);
  });

  let touchX = 0;
  gallery.addEventListener(
    'touchstart',
    e => {
      touchX = e.changedTouches[0]?.clientX ?? 0;
    },
    { passive: true }
  );
  gallery.addEventListener(
    'touchend',
    e => {
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchX;
      if (Math.abs(dx) < 40) return;
      setIndex(dx > 0 ? index - 1 : index + 1);
    },
    { passive: true }
  );
}
