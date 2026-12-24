import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

const WIDTHS = [375, 1440];

async function expectAccessible(page: Page) {
  const { violations } = await new AxeBuilder({ page }).analyze();
  const serious = violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
  expect(serious.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
}

const card = (page: Page, name: string) => page.locator('.product-list').getByRole('link', { name, exact: true });

// Không test nào được gọi ra ngoài: chặn GoatCounter cho mọi trang.
test.beforeEach(async ({ context }) => {
  await context.route(/goatcounter\.com|gc\.zgo\.at/, (route) => route.abort());
});

test('chặn GoatCounter thì trang vẫn hoạt động, chưa có số thì nói rõ (E05)', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('./');

  await expect(page.locator('script[data-goatcounter]')).toHaveAttribute(
    'data-goatcounter',
    'https://site-thu.goatcounter.com/count',
  );
  await expect(page.getByRole('row', { name: /MewBook/ })).toContainText('Chưa có dữ liệu');
  await page.getByRole('button', { name: 'Tiện ích' }).click();
  await expect(card(page, 'MewBook')).toBeHidden();
  expect(errors).toEqual([]);
});

const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test.describe('trang chủ', () => {
  for (const width of WIDTHS) {
    test(`đọc được ở ${width}px: không cuộn ngang, đạt axe (E03, T4)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('./');

      expect(await overflow(page)).toBeLessThanOrEqual(0);
      await expectAccessible(page);
      await page.screenshot({ path: `test-results/screenshots/home-${width}.png`, fullPage: true });
    });
  }

  for (const [width, height] of [
    [390, 740],
    [1440, 800],
  ] as const) {
    test(`màn hình đầu ở ${width}px đã có sản phẩm và nút tải`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await page.goto('./');

      await expect(page.getByRole('heading', { level: 1 })).toHaveText('Sản phẩm của meomuc');
      await expect(page.getByRole('heading', { name: 'MewBook' })).toBeInViewport();
      await expect(page.getByRole('link', { name: /Tải bản 1\.4\.0/ })).toBeInViewport({ ratio: 1 });
    });
  }

  test('lọc theo danh mục rồi mở sản phẩm và tới nút tải (E01)', async ({ page }) => {
    await page.goto('./');
    await page.getByRole('button', { name: 'Tiện ích' }).click();
    await expect(card(page, 'Sổ Tay')).toBeVisible();
    await expect(card(page, 'MewBook')).toBeHidden();

    await page.getByRole('button', { name: 'Công cụ' }).click();
    await card(page, 'MewBook').click();
    await expect(page.getByRole('link', { name: 'Tải bản 1.4.0' })).toHaveAttribute(
      'href',
      'https://github.com/meomuc/mewbook/releases/download/v1.4.0/MewBook-Setup-1.4.0.exe',
    );
  });

  test('đi hết điều khiển bằng bàn phím, focus nhìn thấy được (E02)', async ({ page }) => {
    await page.goto('./');
    const seen: string[] = [];

    for (let i = 0; i < 20; i++) {
      await page.keyboard.press('Tab');
      const focused = await page.evaluate(() => {
        const element = document.activeElement as HTMLElement;
        if (element === document.body) return null;
        return { text: element.textContent?.trim() ?? '', outline: getComputedStyle(element).outlineStyle };
      });
      if (!focused) break;
      expect(focused.outline, focused.text).not.toBe('none');
      seen.push(focused.text);
    }

    for (const name of ['Bỏ qua đến nội dung', 'Tất cả', 'Công cụ', 'Tiện ích', 'MewBook', 'Sổ Tay']) {
      expect(seen).toContain(name);
    }
  });

  test('tắt JavaScript vẫn đọc được và tải được (E04)', async ({ browser, baseURL }) => {
    const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
    const page = await context.newPage();
    await page.goto('./');

    await expect(card(page, 'Sổ Tay')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Tiện ích' })).toBeHidden();
    await card(page, 'MewBook').click();
    await expect(page.getByRole('link', { name: 'Tải bản 1.4.0' })).toBeVisible();
    await context.close();
  });
});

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
    await expect(page.getByText('Giấy phép: AGPL-3.0')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Tải bản 1.4.0' })).toBeVisible();
    await page.getByText('Windows cảnh báo khi cài?').click();
    await expect(page.locator('.download details').getByText('Vẫn chạy', { exact: false })).toBeVisible();
  });

  test('khối QR dùng được ở 375px và không che nút tải (E03)', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 800 });
    await page.goto('mewbook/');

    await expect(page.getByRole('img', { name: 'Mã QR chuyển khoản cho Người Nhận Thử' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Lưu ảnh QR' })).toBeVisible();
    await page.getByRole('link', { name: 'Tải bản 1.4.0' }).click({ trial: true });
    await page.getByRole('link', { name: 'Mời tác giả ly cà phê' }).click();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mời tác giả ly cà phê');
    await expectAccessible(page);
  });

  test('nút sao chép đưa SHA-256 vào clipboard', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('mewbook/');

    await page.getByRole('button', { name: 'Sao chép mã SHA-256' }).click();

    await expect(page.getByRole('status')).toHaveText('Đã sao chép');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('ab'.repeat(32));
  });
});
