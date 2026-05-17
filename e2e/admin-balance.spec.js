import { test, expect } from '@playwright/test';

test.describe('Admin credit', () => {
  test('confirm dialog saves member balance', async ({ page }) => {
    const email = `admin_e2e_${Date.now()}@test.novastock.local`;
    const username = `adm_${Date.now().toString(36).slice(-6)}`;

    await page.goto('/register');
    await page.locator('#reg-username').fill(username);
    await page.locator('#reg-email').fill(email);
    await page.locator('#reg-password').fill('testpass123');
    await page.locator('#reg-birthday').fill('1999-03-20');
    await page.getByRole('button', { name: /สมัครสมาชิก/i }).click();

    await page.goto('/admin');
    await page.locator('input[name="username"]').fill('admin');
    await page.locator('input[name="password"]').fill('novastock');
    await page.getByRole('button', { name: /เข้าสู่ระบบ/i }).click();

    const row = page.locator(`[data-member-row]`).filter({ hasText: `@${username}` });
    await expect(row).toBeVisible({ timeout: 10_000 });

    const input = row.locator('[data-balance-input]');
    await input.fill('250');
    await row.getByRole('button', { name: 'ยืนยัน' }).click();

    await expect(page.getByRole('alertdialog')).toBeVisible();
    await page.getByRole('button', { name: /ยืนยัน/i }).last().click();

    await expect(page.locator('.toast--ok')).toBeVisible({ timeout: 8_000 });
    await expect(input).toHaveValue('250');
  });
});
