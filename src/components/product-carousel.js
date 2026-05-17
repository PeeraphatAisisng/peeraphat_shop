import { icon } from './icons.js';

/**
 * @param {string} slidesHtml
 */
export function productCarouselHtml(slidesHtml) {
  return `
    <div class="product-carousel" data-product-carousel>
      <button type="button" class="carousel-nav carousel-prev" data-carousel-prev aria-label="เลื่อนก่อนหน้า">
        ${icon('chevronLeft', 'icon-sm')}
      </button>

      <div class="carousel-viewport" data-carousel-viewport>
        <div class="carousel-track" data-carousel-track>
          ${slidesHtml}
        </div>
      </div>

      <button type="button" class="carousel-nav carousel-next" data-carousel-next aria-label="เลื่อนถัดไป">
        ${icon('chevronRight', 'icon-sm')}
      </button>

      <div class="carousel-dots" data-carousel-dots></div>
    </div>`;
}

function perViewForWidth(width) {
  if (width < 560) return 1;
  if (width < 900) return 2;
  if (width < 1200) return 3;
  return 4;
}

/**
 * @param {HTMLElement} root
 * @returns {() => void}
 */
export function bindProductCarousel(root) {
  const carousel = root.querySelector('[data-product-carousel]');
  const track = root.querySelector('[data-carousel-track]');
  const viewport = root.querySelector('[data-carousel-viewport]');
  const dotsHost = root.querySelector('[data-carousel-dots]');
  const prevBtn = root.querySelector('[data-carousel-prev]');
  const nextBtn = root.querySelector('[data-carousel-next]');

  if (!carousel || !track || !viewport) return () => {};

  const slides = [...track.querySelectorAll('.carousel-slide')];
  if (!slides.length) return () => {};

  let index = 0;
  let perView = perViewForWidth(window.innerWidth);
  let maxIndex = 0;
  let timer;
  let touchStartX = 0;

  function pageCount() {
    return Math.max(1, Math.ceil(slides.length / perView));
  }

  function syncDots() {
    if (!dotsHost) return;
    const page = Math.floor(index / perView);
    dotsHost.querySelectorAll('[data-carousel-dot]').forEach(dot => {
      const i = Number(dot.dataset.carouselDot);
      dot.classList.toggle('is-active', i === page);
    });
  }

  function buildDots() {
    if (!dotsHost) return;
    const pages = pageCount();
    dotsHost.innerHTML = Array.from({ length: pages }, (_, i) => {
      return `<button type="button" class="carousel-dot${i === 0 ? ' is-active' : ''}" data-carousel-dot="${i}" aria-label="หน้า ${i + 1}"></button>`;
    }).join('');
    syncDots();
  }

  function layout() {
    perView = perViewForWidth(window.innerWidth);
    maxIndex = Math.max(0, slides.length - perView);
    index = Math.min(index, maxIndex);

    const gap = 14;
    const slideWidth = (viewport.clientWidth - gap * (perView - 1)) / perView;
    slides.forEach(slide => {
      slide.style.flexBasis = `${slideWidth}px`;
    });

    const offset = index * (slideWidth + gap);
    track.style.transform = `translate3d(${-offset}px, 0, 0)`;

    prevBtn?.toggleAttribute('disabled', index <= 0);
    nextBtn?.toggleAttribute('disabled', index >= maxIndex);

    syncDots();
  }

  function goTo(next) {
    index = Math.max(0, Math.min(maxIndex, next));
    layout();
  }

  function step(delta) {
    goTo(index + delta);
  }

  function resetTimer() {
    clearInterval(timer);
    timer = window.setInterval(() => {
      if (index >= maxIndex) goTo(0);
      else step(1);
    }, 4500);
  }

  prevBtn?.addEventListener('click', () => {
    step(-1);
    resetTimer();
  });
  nextBtn?.addEventListener('click', () => {
    step(1);
    resetTimer();
  });

  carousel.addEventListener(
    'touchstart',
    e => {
      touchStartX = e.changedTouches[0]?.clientX ?? 0;
    },
    { passive: true }
  );
  carousel.addEventListener(
    'touchend',
    e => {
      const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX;
      if (Math.abs(dx) < 40) return;
      step(dx > 0 ? -1 : 1);
      resetTimer();
    },
    { passive: true }
  );

  dotsHost?.addEventListener('click', e => {
    const dot = e.target.closest('[data-carousel-dot]');
    if (!dot) return;
    goTo(Number(dot.dataset.carouselDot) * perView);
    resetTimer();
  });

  const onResize = () => {
    buildDots();
    layout();
  };
  window.addEventListener('resize', onResize);

  buildDots();
  layout();
  resetTimer();

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    clearInterval(timer);
  }

  return () => {
    clearInterval(timer);
    window.removeEventListener('resize', onResize);
  };
}
