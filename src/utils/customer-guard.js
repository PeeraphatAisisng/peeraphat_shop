/** path ปลอดภัยสำหรับ redirect หลัง login */
export function safeReturnPath(path, fallback = '/') {
  if (!path || typeof path !== 'string') return fallback;
  if (!path.startsWith('/') || path.startsWith('//')) return fallback;
  return path;
}

export function loginUrl(nextPath = '/') {
  return `/login?next=${encodeURIComponent(safeReturnPath(nextPath))}`;
}

export function getLoginReturnPath(fallback = '/') {
  const next = new URLSearchParams(window.location.search).get('next');
  return safeReturnPath(next, fallback);
}
