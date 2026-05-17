import { rateLimit, rateLimitMessage } from '../lib/rate-limit.js';

function assertRateLimit(key, opts) {
  const result = rateLimit(key, opts);
  if (!result.ok) throw new Error(rateLimitMessage(result.retryAfterMs));
}

const API_BASE = import.meta.env.VITE_API_BASE ?? '';

function delay(ms = 40) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Replace body with real fetch when backend is ready.
 * @param {string} path
 * @param {RequestInit} [init]
 */
export async function apiRequest(path, init = {}) {
  assertRateLimit(`api:${path}`, { max: 40, windowMs: 60_000 });
  const url = `${API_BASE}${path}`;
  const response = await fetch(url, {
    headers: { Accept: 'application/json', ...(init.headers ?? {}) },
    ...init,
  });
  if (!response.ok) {
    throw new Error(`API ${response.status}: ${path}`);
  }
  return response.json();
}

/** Mock latency — remove or set VITE_MOCK_DELAY=0 when using real API */
export async function withMockLatency(data, ms = Number(import.meta.env.VITE_MOCK_DELAY ?? 60)) {
  assertRateLimit('mock-api', { max: 120, windowMs: 60_000 });
  if (ms > 0) await delay(ms);
  return data;
}
