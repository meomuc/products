import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, describe, expect, it } from 'vitest';
import { publishUpdate } from '../scripts/publish-update.ts';
import { loadContent } from '../src/lib/content.ts';
import { buildSite, markdown, sampleProduct, type Site } from './helpers/site.ts';

const NOTES = `# Sample 1.4.0 (2026-10-13)

Bản này thêm thùng rác.

## Điểm mới
- **Thùng rác**: khôi phục được file đã xóa.
- Bộ lọc theo [máy đọc](https://example.com/may).

## Đã đổi
- Nút xóa không chuyển file đi.

## Tải về
- \`Sample-Setup-1.4.0.exe\`
<!-- ghi chú nội bộ của mẫu release -->
`;

const release = (body = NOTES, extra = {}) =>
  JSON.stringify({ name: 'Sample 1.4.0', body, publishedAt: '2026-10-14T04:52:03Z', isDraft: false, isPrerelease: false, ...extra });

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

function workspace() {
  const root = mkdtempSync(join(tmpdir(), 'publish-'));
  dirs.push(root);
  mkdirSync(join(root, 'content', 'products'), { recursive: true });
  writeFileSync(join(root, 'content', 'products', 'sample-app.md'), markdown(sampleProduct()));
  return { contentDir: join(root, 'content'), publicDir: join(root, 'public') };
}

const gh = (output: string, code = 0) => {
  const calls: string[] = [];
  return {
    calls,
    run: async (command: string, args: string[]) => {
      calls.push([command, ...args].join(' '));
      return { code, output };
    },
  };
};

const publish = (dirsOf: ReturnType<typeof workspace>, run = gh(release()).run, slug = 'sample-app') =>
  publishUpdate({ slug, version: '1.4.0', ...dirsOf, run });

describe('tạo bài từ release', () => {
  it('lấy tiêu đề, ngày, điểm mới; bỏ mục tải về và chú thích ẩn', async () => {
    const work = workspace();
    const fake = gh(release());

    const result = await publish(work, fake.run);

    expect(fake.calls).toEqual([
      'gh release view v1.4.0 --repo meomuc/sample --json name,body,publishedAt,isDraft,isPrerelease',
    ]);
    expect(result.created).toBe(true);
    const [update] = loadContent(work).updates;
    expect(update).toMatchObject({
      version: '1.4.0',
      date: '2026-10-14',
      title: 'Sample 1.4.0',
      highlights: ['Thùng rác: khôi phục được file đã xóa.', 'Bộ lọc theo máy đọc.'],
      media: [],
    });
    expect(update?.body).toContain('Nút xóa không chuyển file đi.');
    expect(update?.body).toContain('#### Đã đổi');
    expect(update?.body).not.toContain('Tải về');
    expect(update?.body).not.toContain('nội bộ');
    expect(update?.body).not.toContain('Sample 1.4.0 (2026');
  });

  it('chạy lại không ghi đè bài đã sửa tay (C06)', async () => {
    const work = workspace();
    const { path } = await publish(work);
    writeFileSync(path, `${readFileSync(path, 'utf8')}\nĐã sửa tay.\n`);
    const fake = gh(release('- khác'));

    const again = await publish(work, fake.run);

    expect(again).toEqual({ path, created: false });
    expect(fake.calls).toEqual([]);
    expect(readFileSync(path, 'utf8')).toContain('Đã sửa tay.');
  });

  it('release không có notes vẫn tạo được bài', async () => {
    const work = workspace();

    await publish(work, gh(release('')).run);

    expect(loadContent(work).updates[0]?.highlights).toEqual(['Phiên bản 1.4.0']);
  });

  it.each([
    ['HTML thô trong notes', gh(release('- a\n\n<img src=x onerror=alert(1)>')).run, 'HTML thô'],
    ['link javascript:', gh(release('- [a](javascript:alert(1))')).run, 'link chỉ được là https'],
    ['bản nháp', gh(release(NOTES, { isDraft: true })).run, 'nháp'],
    ['bản thử', gh(release(NOTES, { isPrerelease: true })).run, 'thử'],
    ['không có release', gh('release not found', 1).run, 'release not found'],
  ])('từ chối %s và không ghi file', async (_label, run, message) => {
    const work = workspace();

    await expect(publish(work, run)).rejects.toThrow(message);
    expect(loadContent(work).updates).toEqual([]);
  });

  it('sản phẩm không tồn tại thì dừng', async () => {
    await expect(publish(workspace(), gh(release()).run, 'khong-co')).rejects.toThrow('khong-co');
  });
});

describe('lịch sử phiên bản trên trang sản phẩm', () => {
  let site: Site | undefined;
  afterAll(() => site?.cleanup());

  it('xếp bản mới trước, có điểm mới, ảnh, video và YouTube', async () => {
    const update = (version: string, media: unknown[] = []) =>
      markdown(
        { version, date: '2026-10-14', title: `Bản ${version}`, highlights: [`Mới ở ${version}`], media },
        'Chi tiết.',
      );
    site = await buildSite({
      files: {
        'content/products/sample-app.md': markdown(sampleProduct()),
        'content/updates/sample-app/1.9.0.md': update('1.9.0'),
        'content/updates/sample-app/1.10.0.md': update('1.10.0', [
          { type: 'image', src: '/media/sample-app/a.webp', alt: 'Ảnh mới' },
          { type: 'video', src: '/media/sample-app/v.mp4', alt: 'Video mới' },
          { type: 'youtube', id: 'abcdefghijk', alt: 'Demo' },
        ]),
        'public/media/sample-app/a.webp': 'x',
        'public/media/sample-app/v.mp4': 'x',
      },
    });

    expect(site.ok, site.log).toBe(true);
    const page = site.read('sample-app/index.html');
    expect(page.indexOf('Bản 1.10.0')).toBeLessThan(page.indexOf('Bản 1.9.0'));
    expect(page).toContain('Mới ở 1.10.0');
    expect(page).toContain('src="/products/media/sample-app/a.webp" alt="Ảnh mới"');
    expect(page).toContain('src="/products/media/sample-app/v.mp4"');
    expect(page).toContain('src="https://www.youtube-nocookie.com/embed/abcdefghijk"');
  });
});
