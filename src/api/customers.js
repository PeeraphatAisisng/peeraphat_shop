import { getAllCustomers, useSupabaseAuth } from '../state/customer-auth.js';
import { getBalance, getPurchases, setBalance, updatePurchaseStatus } from '../state/wallet.js';
import { rateLimit, rateLimitMessage } from '../lib/rate-limit.js';
import { withMockLatency } from './client.js';

/**
 * GET /api/customers — รายชื่อสมาชิก (admin)
 * ตอนนี้: localStorage | อนาคต: Supabase profiles table
 */
export async function fetchCustomers() {
  const list = useSupabaseAuth()
    ? getAllCustomers() // TODO: supabase.from('profiles').select('*')
    : getAllCustomers();

  return withMockLatency(
    list.map(customer => ({
      ...customer,
      balance: getBalance(customer.id),
    }))
  );
}

/**
 * PATCH /api/customers/:id/balance — แก้เครดิตสมาชิก (admin)
 */
export async function patchCustomerBalance(userId, amount, note) {
  const limited = rateLimit(`admin:balance:${userId}`, { max: 30, windowMs: 60_000 });
  if (!limited.ok) {
    return withMockLatency({ error: rateLimitMessage(limited.retryAfterMs) });
  }
  const result = setBalance(userId, amount, { note: note || 'ปรับโดยแอดมิน' });
  if (!result.ok) return withMockLatency({ error: result.error });
  return withMockLatency({ userId, balance: result.balance, previous: result.previous });
}

/** GET /api/customers/:id/purchases — ประวัติสั่งซื้อของสมาชิก */
export async function fetchCustomerPurchases(userId) {
  if (!userId) return withMockLatency([]);
  return withMockLatency(getPurchases(userId, 'all'));
}

/** PATCH — อัปเดตสถานะรายการสั่งซื้อ */
export async function patchCustomerPurchaseStatus(userId, purchaseId, status) {
  const updated = updatePurchaseStatus(purchaseId, userId, status);
  return withMockLatency(updated);
}
