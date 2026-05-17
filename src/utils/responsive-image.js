/**
 * รูป lazy + decoding async; รองรับ ?format=webp ถ้า CDN รองรับ
 * @param {string} src
 * @param {{ alt?: string; className?: string; loading?: 'lazy' | 'eager'; fetchPriority?: 'high' | 'low' | 'auto'; sizes?: string }} [opts]
 */
export function responsiveImageHtml(src, opts = {}) {
  if (!src) return '';

  const {
    alt = '',
    className = '',
    loading = 'lazy',
    fetchPriority,
    sizes = '(max-width: 640px) 100vw, 320px',
  } = opts;

  const isData = src.startsWith('data:');
  const webpSrc = isData || src.includes('format=') ? null : `${src}${src.includes('?') ? '&' : '?'}format=webp`;

  const attrs = [
    `alt="${escapeAttr(alt)}"`,
    className ? `class="${escapeAttr(className)}"` : '',
    `loading="${loading}"`,
    'decoding="async"',
    fetchPriority ? `fetchpriority="${fetchPriority}"` : '',
  ]
    .filter(Boolean)
    .join(' ');

  if (!webpSrc) {
    return `<img src="${escapeAttr(src)}" ${attrs} />`;
  }

  return `
    <picture>
      <source type="image/webp" srcset="${escapeAttr(webpSrc)}" sizes="${escapeAttr(sizes)}" />
      <img src="${escapeAttr(src)}" ${attrs} />
    </picture>`;
}

function escapeAttr(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;');
}
