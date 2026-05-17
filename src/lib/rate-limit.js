const buckets = new Map();

/**
 * Client-side rate limit (ป้องกัน spam — ไม่แทน server)
 * @param {string} key
 * @param {{ max?: number, windowMs?: number }} opts
 */
export function rateLimit(key, { max = 12, windowMs = 60_000 } = {}) {
  const now = Date.now();
  let bucket = buckets.get(key);
  if (!bucket || now - bucket.start > windowMs) {
    bucket = { start: now, count: 0 };
    buckets.set(key, bucket);
  }
  bucket.count += 1;
  if (bucket.count > max) {
    const retryAfterMs = windowMs - (now - bucket.start);
    return { ok: false, retryAfterMs: Math.max(0, retryAfterMs) };
  }
  return { ok: true, remaining: max - bucket.count };
}

export function rateLimitMessage(retryAfterMs) {
  const sec = Math.ceil(retryAfterMs / 1000);
  return `ลองใหม่ใน ${sec} วินาที`;
}
