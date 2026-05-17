import { isAdmin, logout } from '../state/auth.js';
import { renderAdminLogin } from './admin-login.js';
import { renderAdmin } from './admin.js';

export async function renderAdminGate(outlet, ctx) {
  if (isAdmin()) {
    await renderAdmin(outlet, ctx);
    return;
  }
  renderAdminLogin(outlet, {
    ...ctx,
    onSuccess: () => renderAdminGate(outlet, ctx),
  });
}

export { logout };
