const SESSION_KEY = 'novastock_admin_session';
const SESSION_MS = 8 * 60 * 60 * 1000;

const ADMIN_USER = import.meta.env.VITE_ADMIN_USER ?? 'admin';
const ADMIN_PASS = import.meta.env.VITE_ADMIN_PASS ?? 'novastock';

function readSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function isAdmin() {
  const session = readSession();
  if (!session?.exp) return false;
  if (Date.now() > session.exp) {
    logout();
    return false;
  }
  return true;
}

/** @returns {boolean} */
export function login(username, password) {
  if (username !== ADMIN_USER || password !== ADMIN_PASS) return false;
  sessionStorage.setItem(
    SESSION_KEY,
    JSON.stringify({ exp: Date.now() + SESSION_MS, user: username })
  );
  return true;
}

export function logout() {
  sessionStorage.removeItem(SESSION_KEY);
}

export function getAdminUser() {
  return readSession()?.user ?? null;
}
