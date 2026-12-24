import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { contentDirs, loadContent } from '../src/lib/content.ts';
import { isSafeUrl, renderMarkdown } from '../src/lib/markdown.ts';
import { withBase } from '../src/lib/urls.ts';
import { markdown, sampleProduct } from './helpers/site.ts';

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

const product = (overrides = {}, body?: string) => markdown(sampleProduct(overrides), body);
const update = (overrides = {}, body?: string) =>
  markdown(
    { version: '1.0.0', date: '2026-10-14', title: 'Bản đầu', highlights: ['Có gì mới'], ...overrides },
    body,
  );

describe('nội dung hợp lệ', () => {
  it('đọc sản phẩm và bài cập nhật', () => {
    const content = load({
      'content/products/app.md': product(),
      'content/updates/app/1.0.0.md': update(),
    })();

    expect(content.products.map((p) => p.slug)).toEqual(['app']);
    expect(content.updates.map((u) => [u.slug, u.version, u.date])).toEqual([['app', '1.0.0', '2026-10-14']]);
  });
});

describe('cấu hình đường dẫn', () => {
  it('mặc định đọc src/content và public, biến SHOWCASE_* ghi đè', () => {
    expect(contentDirs({})).toEqual({ contentDir: join('src', 'content'), publicDir: 'public' });
    expect(contentDirs({ SHOWCASE_CONTENT_DIR: 'a', SHOWCASE_PUBLIC_DIR: 'b' })).toEqual({
      contentDir: 'a',
      publicDir: 'b',
    });
  });

  it('gắn base vào đường dẫn nội bộ', () => {
    expect(withBase('/mewbook/', '/products/')).toBe('/products/mewbook/');
    expect(withBase('', '/products')).toBe('/products/');
  });

  it('bỏ qua file lạc trong updates/ và cho phép chưa có nội dung', () => {
    expect(load({ 'content/updates/ghi-chu.txt': 'x' })()).toEqual({ products: [], updates: [], donation: null });
  });
});

describe('nội dung sai nêu đúng file và trường (B13)', () => {
  it.each([
    ['thiếu trường', { 'content/products/app.md': product({ name: undefined }) }, 'products/app.md: trường "name"'],
    ['slug sai', { 'content/products/My_App.md': product() }, 'products/My_App.md: trường "slug"'],
    [
      'owner lạ',
      { 'content/products/app.md': product({ releaseRepo: 'nguoi-la/app' }) },
      'trường "releaseRepo"',
    ],
    [
      'thiếu alt',
      { 'content/products/app.md': product({ cover: { src: '/media/app/a.webp' } }) },
      'trường "cover.alt"',
    ],
    ['ảnh trong bài thiếu alt', { 'content/products/app.md': product({}, '![](/media/a.webp)') }, 'ảnh thiếu alt'],
    ['HTML thô', { 'content/products/app.md': product({}, 'a <script>alert(1)</script>') }, 'HTML thô'],
    ['link javascript:', { 'content/products/app.md': product({}, '[x](javascript:alert(1))') }, 'link chỉ được là https'],
    ['link http', { 'content/products/app.md': product({}, 'xem http://example.com') }, 'link chỉ được là https'],
    [
      'link frontmatter không https',
      { 'content/products/app.md': product({ links: { source: 'javascript:alert(1)' } }) },
      'trường "links.source"',
    ],
    ['thiếu frontmatter', { 'content/products/app.md': 'không có gì' }, 'thiếu khối frontmatter'],
    ['YAML hỏng', { 'content/products/app.md': '---\nname: "a\n---\n' }, 'YAML sai cú pháp'],
    ['bài cập nhật mồ côi', { 'content/updates/khac/1.0.0.md': update() }, 'không có sản phẩm tên "khac"'],
    [
      'version lệch tên file',
      { 'content/products/app.md': product(), 'content/updates/app/2.0.0.md': update() },
      'trường "version" không khớp tên file',
    ],
  ])('%s', (_label, files, expected) => {
    expect(load(files)).toThrow(expected);
  });
});

describe('media (B14)', () => {
  const cover = { cover: { src: '/media/app/cover.webp', alt: 'Ảnh bìa' } };

  it('ảnh lớn hơn 500 KB bị chặn', () => {
    const files = {
      'content/products/app.md': product(cover),
      'public/media/app/cover.webp': Buffer.alloc(501 * 1024),
    };

    expect(load(files)).toThrow('lớn hơn 500 KB');
  });

  it('video lớn hơn 10 MB bị chặn', () => {
    const files = {
      'content/products/app.md': product(),
      'content/updates/app/1.0.0.md': update({ media: [{ type: 'video', src: '/media/app/v.mp4', alt: 'Demo' }] }),
      'public/media/app/v.mp4': Buffer.alloc(10 * 1024 * 1024 + 1),
    };

    expect(load(files)).toThrow('lớn hơn 10240 KB');
  });

  it('file không tồn tại bị chặn', () => {
    expect(load({ 'content/products/app.md': product(cover) })).toThrow('không tìm thấy file');
  });
});

describe('markdown', () => {
  it.each(['https://a.vn/x', '/media/a.webp', 'trang-khac/', '#muc'])('nhận %s', (url) => {
    expect(isSafeUrl(url)).toBe(true);
  });

  it.each(['javascript:alert(1)', 'data:text/html,x', '//a.vn', 'http://a.vn', 'java\tscript:x', '/\\a.vn'])(
    'chặn %s',
    (url) => {
      expect(isSafeUrl(url)).toBe(false);
    },
  );

  it('gắn base vào đường dẫn gốc khi render', () => {
    expect(renderMarkdown('![a](/media/a.webp) [b](https://a.vn)', '/products/')).toContain(
      'src="/products/media/a.webp"',
    );
  });
});
