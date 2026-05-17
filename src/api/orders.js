import { rateLimit, rateLimitMessage } from '../lib/rate-limit.js';
import { orders } from '../data/orders.js';
import { withMockLatency } from './client.js';

let orderStore = [...orders];

/**
 * GET /api/orders
 */
export async function fetchOrders() {
  return withMockLatency([...orderStore]);
}

/**
 * PATCH /api/orders/:id
 */
export async function updateOrderStatus(id, status) {
  const index = orderStore.findIndex(order => order.id === id);
  if (index === -1) return null;
  orderStore[index] = { ...orderStore[index], status };
  return withMockLatency(orderStore[index]);
}

/**
 * POST /api/orders — checkout submit (mock)
 */
export async function createOrder(payload) {
  const limited = rateLimit('order:create', { max: 8, windowMs: 60_000 });
  if (!limited.ok) {
    return withMockLatency({ error: rateLimitMessage(limited.retryAfterMs) });
  }

  const id = `A${1025 + orderStore.length}`;
  const order = {
    id,
    user: payload.robloxUser || payload.name || 'guest',
    status: 'pending',
    total: payload.total,
    items: payload.itemCount,
    createdAt: new Date().toISOString(),
  };
  orderStore = [order, ...orderStore];
  return withMockLatency(order);
}
