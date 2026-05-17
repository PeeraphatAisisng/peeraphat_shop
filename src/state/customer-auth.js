const USERS_KEY = 'novastock_users_v1';
const SESSION_KEY = 'novastock_customer_session';
const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

async function hashPassword(password) {
  const data = new TextEncoder().encode(password);
  const buf = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
}

function normalizeEmail(email) {
  return email.trim().toLowerCase();
}

function normalizeUsername(username) {
  return username.trim().toLowerCase();
}

function loadUsers() {
  try {
    const raw = localStorage.getItem(USERS_KEY);
    const users = raw ? JSON.parse(raw) : [];
    return users.map(u => ({
      ...u,
      username: u.username || u.email?.split('@')[0] || '',
      birthday: u.birthday ?? '',
      phone: u.phone ?? '',
    }));
  } catch {
    return [];
  }
}

function saveUsers(users) {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function readSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isCustomerLoggedIn() {
  const session = readSession();
  if (!session?.exp || !session.userId) return false;
  if (Date.now() > session.exp) {
    logoutCustomer();
    return false;
  }
  return true;
}

export function getCustomer() {
  if (!isCustomerLoggedIn()) return null;
  const session = readSession();
  return loadUsers().find(u => u.id === session.userId) ?? null;
}

export function getAllCustomers() {
  return loadUsers().map(({ passwordHash, ...user }) => user);
}

function findUserByLogin(login) {
  const value = login.trim();
  if (!value) return null;
  const users = loadUsers();
  if (value.includes('@')) {
    const email = normalizeEmail(value);
    return users.find(u => u.email === email) ?? null;
  }
  const username = normalizeUsername(value);
  return users.find(u => u.username === username) ?? null;
}

export async function registerCustomer({ username, email, password, birthday, phone }) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedUsername = normalizeUsername(username);

  if (!normalizedUsername || !USERNAME_RE.test(normalizedUsername)) {
    return { ok: false, error: 'Username ใช้ a-z, 0-9, _ ได้ 3–20 ตัว' };
  }
  if (!normalizedEmail || !password || password.length < 6) {
    return { ok: false, error: 'กรอกอีเมลและรหัสผ่านอย่างน้อย 6 ตัว' };
  }
  if (!birthday?.trim()) {
    return { ok: false, error: 'กรุณาเลือกวันเกิด' };
  }

  const users = loadUsers();
  if (users.some(u => u.email === normalizedEmail)) {
    return { ok: false, error: 'อีเมลนี้ถูกใช้แล้ว' };
  }
  if (users.some(u => u.username === normalizedUsername)) {
    return { ok: false, error: 'Username นี้ถูกใช้แล้ว' };
  }

  const user = {
    id: `u_${Date.now()}`,
    username: normalizedUsername,
    email: normalizedEmail,
    displayName: normalizedUsername,
    birthday: birthday.trim(),
    phone: phone?.trim() || '',
    passwordHash: await hashPassword(password),
    createdAt: new Date().toISOString(),
  };

  users.unshift(user);
  saveUsers(users);
  startSession(user.id);
  return { ok: true, user };
}

/** Login ด้วย username หรืออีเมล */
export async function loginCustomer(login, password) {
  const user = findUserByLogin(login);
  if (!user) return { ok: false, error: 'ไม่พบบัญชีนี้' };

  const hash = await hashPassword(password);
  if (user.passwordHash !== hash) return { ok: false, error: 'รหัสผ่านไม่ถูกต้อง' };

  startSession(user.id);
  return { ok: true, user };
}

function startSession(userId) {
  localStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ userId, exp: Date.now() + SESSION_MS })
  );
}

export function logoutCustomer() {
  localStorage.removeItem(SESSION_KEY);
}

export function useSupabaseAuth() {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}

/** บัญชีทดสอบ — สร้างใน localStorage ถ้ายังไม่มี */
const DEMO_CUSTOMERS = [
  {
    id: 'u_demo_marlrock342',
    username: 'marlrock342',
    email: 'marlrock342@test.novastock.local',
    password: 'markrock342',
    birthday: '2000-01-01',
    phone: '',
  },
];

export async function seedDemoCustomers() {
  const users = loadUsers();
  let changed = false;

  for (const demo of DEMO_CUSTOMERS) {
    const username = normalizeUsername(demo.username);
    if (users.some(u => u.username === username)) continue;

    users.push({
      id: demo.id,
      username,
      email: normalizeEmail(demo.email),
      displayName: username,
      birthday: demo.birthday,
      phone: demo.phone,
      passwordHash: await hashPassword(demo.password),
      createdAt: new Date().toISOString(),
    });
    changed = true;
  }

  if (changed) saveUsers(users);
}
