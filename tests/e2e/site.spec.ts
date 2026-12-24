import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WIDTHS = [375, 1440];

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
}

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('trang sản phẩm', () => {
  for (const width of WIDTHS) {
    test(`đọc được ở ${width}px: không cuộn ngang, đạt axe (E03, T4)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('mewbook/');

      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await expectAccessible(page);
      await page.screenshot({ path: `test-results/screenshots/product-${width}.png`, fullPage: true });
    });
  }

  test('có ảnh bìa, giấy phép, nút tải và hướng dẫn SmartScreen', async ({ page }) => {
    await page.goto('mewbook/');

    const cover = page.getByRole('img', { name: /MewBook/ }).first();
    await expect(cover).toBeVisible();
    expect(await cover.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
    await expect(page.getByText('AGPL-3.0')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tải bản 1.4.0' })).toBeVisible();
    await page.getByText('Windows cảnh báo khi cài?').click();
    await expect(page.getByText('Vẫn chạy', { exact: false })).toBeVisible();
  });

  test('nút sao chép đưa SHA-256 vào clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('mewbook/');

    await page.getByRole('button', { name: 'Sao chép mã SHA-256' }).click();

    await expect(page.getByRole('status')).toHaveText('Đã sao chép');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ab'.repeat(32));
  });
});
