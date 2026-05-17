const MAX_BYTES = 900_000;

/** loading / decoding / fetchpriority สำหรับ Lighthouse */
export function imgPerfAttrs({ lazy = true, priority = false } = {}) {
  const loading = lazy && !priority ? 'lazy' : 'eager';
  const parts = [`loading="${loading}"`, 'decoding="async"'];
  if (priority) parts.push('fetchpriority="high"');
  return parts.join(' ');
}

/**
 * @param {File} file
 * @returns {Promise<{ ok: true; dataUrl: string } | { ok: false; error: string }>}
 */
export function readImageAsDataUrl(file) {
  if (!file?.type?.startsWith('image/')) {
    return Promise.resolve({ ok: false, error: 'เลือกไฟล์รูปภาพเท่านั้น' });
  }
  if (file.size > MAX_BYTES) {
    return Promise.resolve({ ok: false, error: 'รูปใหญ่เกินไป (สูงสุด ~900KB)' });
  }

  return new Promise(resolve => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve({ ok: true, dataUrl: reader.result });
      } else {
        resolve({ ok: false, error: 'อ่านรูปไม่สำเร็จ' });
      }
    };
    reader.onerror = () => resolve({ ok: false, error: 'อ่านรูปไม่สำเร็จ' });
    reader.readAsDataURL(file);
  });
}
