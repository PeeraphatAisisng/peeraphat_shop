const OUTBOX_KEY = 'novastock_notify_outbox_v1';

function loadOutbox() {
  try {
    const raw = localStorage.getItem(OUTBOX_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function saveOutbox(items) {
  localStorage.setItem(OUTBOX_KEY, JSON.stringify(items.slice(0, 40)));
}

function pushOutbox(entry) {
  const list = loadOutbox();
  list.unshift(entry);
  saveOutbox(list);
}

async function postJson(url, body) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response.json().catch(() => ({}));
}

function webhookUrl() {
  return (
    import.meta.env.VITE_ORDER_WEBHOOK_URL?.trim() ||
    import.meta.env.VITE_WEBHOOK_URL?.trim() ||
    ''
  );
}

function emailApiUrl() {
  return import.meta.env.VITE_ORDER_EMAIL_API_URL?.trim() || '';
}

/**
 * ส่ง webhook + อีเมลยืนยันออเดอร์
 * @param {Record<string, unknown>} payload
 */
export async function notifyOrderConfirmed(payload) {
  const orderId = payload.orderId ?? payload.order?.id;
  const envelope = {
    event: 'order.confirmed',
    sentAt: new Date().toISOString(),
    orderId,
    ...payload,
  };

  const results = { webhook: null, email: null };
  const hook = webhookUrl();
  const mailApi = emailApiUrl();

  if (hook) {
    try {
      await postJson(hook, envelope);
      results.webhook = { ok: true };
    } catch (err) {
      results.webhook = { ok: false, error: err.message };
    }
  } else {
    results.webhook = { skipped: true };
  }

  const to = payload.customerEmail ?? payload.customer?.email;
  const subject = `ยืนยันคำสั่งซื้อ #${orderId} — Peeraphat Shop`;

  if (mailApi && to) {
    try {
      await postJson(mailApi, { to, subject, template: 'order_confirmed', data: envelope });
      results.email = { ok: true };
    } catch (err) {
      results.email = { ok: false, error: err.message };
    }
  } else {
    results.email = { skipped: !to, demo: true };
    pushOutbox({
      kind: 'email',
      createdAt: envelope.sentAt,
      to: to || '—',
      subject,
      payload: { order: { id: orderId, total: payload.total ?? payload.order?.total } },
      webhook: results.webhook,
      demo: true,
    });
  }

  pushOutbox({
    kind: 'order',
    createdAt: envelope.sentAt,
    payload: { order: { id: orderId, total: payload.total ?? payload.order?.total } },
    webhook: results.webhook,
  });

  if (import.meta.env.DEV) {
    console.info('[notify] order.confirmed', { orderId, results });
  }

  return results;
}

/** รายการแจ้งเตือนในแอดมิน */
export function getNotificationOutbox() {
  return loadOutbox();
}

/** @deprecated ใช้ getNotificationOutbox */
export function getNotificationQueue() {
  return loadOutbox();
}
