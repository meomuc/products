import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { loadContent } from '../src/lib/content.ts';
import { release } from './helpers/releases.ts';
import { ROOT, buildSite, markdown, sampleProduct, type Site } from './helpers/site.ts';

const qr = Buffer.from('ảnh QR giả dùng cho test');
const pinned = createHash('sha256').update(qr).digest('hex');
const config = (recipient: string | null, qrSha256: string | null) => JSON.stringify({ recipient, qrSha256 });

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function load(files: Record<string, string | Buffer>) {
  const root = mkdtempSync(join(tmpdir(), 'showcase-'));
  dirs.push(root);
  for (const [path, data] of Object.entries(files)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), data);
  }
  return () => loadContent({ contentDir: join(root, 'content'), publicDir: join(root, 'public') });
}

describe('mã QR quyên góp được ghim (S01)', () => {
  it('nội dung thật của repo khớp mã băm ghim', () => {
    expect(() =>
      loadContent({ contentDir: join(ROOT, 'src', 'content'), publicDir: join(ROOT, 'public') }),
    ).not.toThrow();
  });

  it('khớp thì dùng được', () => {
    const content = load({ 'content/donate.json': config('Người Nhận', pinned), 'public/donate/qr.png': qr })();

    expect(content.donation).toEqual({ recipient: 'Người Nhận' });
  });

  it('chưa đặt QR thì không có khối quyên góp', () => {
    expect(load({ 'content/donate.json': config(null, null) })().donation).toBeNull();
  });

  it.each([
    ['ảnh bị đổi', { 'content/donate.json': config('A', pinned), 'public/donate/qr.png': Buffer.from('khác') }],
    ['ảnh chưa ghim mã băm', { 'content/donate.json': config('A', null), 'public/donate/qr.png': qr }],
    ['ảnh không có cấu hình', { 'public/donate/qr.png': qr }],
    ['mất ảnh đã ghim', { 'content/donate.json': config('A', pinned) }],
    ['thiếu tên người nhận', { 'content/donate.json': config(null, pinned), 'public/donate/qr.png': qr }],
  ])('%s thì build đỏ', (_label, files) => {
    expect(load(files)).toThrow(/donate/);
  });
});

describe('khối quyên góp trên site', () => {
  let site: Site | undefined;
  afterAll(() => site?.cleanup());

  it('nằm sau nút tải, có tên người nhận, nút lưu ảnh và liên kết ở chân trang', async () => {
    site = await buildSite({
      files: {
        'content/products/sample-app.md': markdown(sampleProduct()),
        'content/donate.json': config('Người Nhận', pinned),
        'public/donate/qr.png': qr,
      },
      releases: { 'meomuc/sample': [release('v1.0.0')] },
    });

    expect(site.ok, site.log).toBe(true);
    const page = site.read('sample-app/index.html');
    expect(page.indexOf('Tải bản 1.0.0')).toBeLessThan(page.indexOf('/products/donate/qr.png'));
    expect(page).toContain('alt="Mã QR chuyển khoản cho Người Nhận"');
    expect(page).toContain('Lưu ảnh QR');
    expect(site.read('index.html')).toContain('href="/products/moi-ca-phe/"');
    expect(site.read('moi-ca-phe/index.html')).toContain('Người Nhận');
  });
});
