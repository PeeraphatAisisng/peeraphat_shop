import { test, expect } from '@playwright/test';

test.describe('Checkout flow', () => {
  test('register, add to cart, submit order', async ({ page }) => {
    const email = `e2e_${Date.now()}@test.novastock.local`;
    const username = `e2e_${Date.now().toString(36).slice(-6)}`;

    await page.goto('/register');
    await page.locator('#reg-username').fill(username);
    await page.locator('#reg-email').fill(email);
    await page.locator('#reg-password').fill('testpass123');
    await page.locator('#reg-birthday').fill('2000-06-15');
    await page.getByRole('button', { name: /สมัครสมาชิก/i }).click();

    await expect(page).toHaveURL(/\/(products)?/);

    await page.goto('/products');
    const addBtn = page.locator('[data-add-cart]').first();
    await addBtn.waitFor({ state: 'visible' });
    await addBtn.click();

    await page.goto('/checkout');
    await page.getByRole('button', { name: 'ถัดไป' }).click();
    await page.getByLabel(/Roblox/i).fill('e2e_player');
    await page.getByRole('button', { name: 'ถัดไป' }).click();
    await page.getByRole('button', { name: 'ยืนยัน' }).click();

    await expect(page.getByText(/สำเร็จ/)).toBeVisible({ timeout: 15_000 });
  });
});
