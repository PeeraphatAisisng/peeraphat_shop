import { test, expect } from '@playwright/test';

test('หน้าแรกโหลดได้', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.site-logo img.logo-img')).toHaveAttribute('alt', 'Peeraphat Shop');
  await expect(page.locator('.mega-title, .block-title').first()).toBeVisible();
});

test('หน้า login แสดงฟอร์ม', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('#login-form, [data-login-form]')).toBeVisible();
});

test('wallet บังคับ login', async ({ page }) => {
  await page.goto('/wallet');
  await expect(page.getByRole('link', { name: 'เข้าสู่ระบบ' })).toBeVisible();
});

test('checkout บังคับ login', async ({ page }) => {
  await page.goto('/checkout');
  await expect(page.getByText('เข้าสู่ระบบก่อนสั่งซื้อ')).toBeVisible();
});
