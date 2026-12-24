import { describe, expect, it } from 'vitest';
import { collectStats } from '../scripts/collect-stats.ts';
import type { Product } from '../src/lib/content.ts';
import { fetchReleases, summarizeReleases } from '../src/lib/releases.ts';
import { release } from './helpers/releases.ts';

const rule = { releaseRepo: 'meomuc/sample', tagPrefix: 'v', assetPattern: 'Sample-Setup-*.exe' };

describe('tóm tắt release', () => {
  it('chỉ file khớp mẫu được tính lượt tải và làm nút tải (B03)', () => {
    const summary = summarizeReleases(
      [
        release('v1.4.0', [
          ['Sample-1.4.0-source.zip', 100],
          ['Sample-Setup-1.4.0.exe', 13],
          ['SHA256SUMS.txt', 7],
        ]),
        release('v1.3.0', [['Sample-Setup-1.3.0.exe', 26]]),
      ],
      rule,
    );

    expect(summary.downloads).toBe(39);
    expect(summary.latest).toEqual({
      version: '1.4.0',
      date: '2026-10-14',
      name: 'Sample-Setup-1.4.0.exe',
      url: 'https://github.com/meomuc/sample/releases/download/v1.4.0/Sample-Setup-1.4.0.exe',
      size: 105_472_720,
      sha256: 'ab'.repeat(32),
    });
  });

  it('nút tải bỏ qua draft và prerelease semver cao hơn (B05)', () => {
    const summary = summarizeReleases(
      [
        release('v3.0.0', undefined, { draft: true }),
        release('v2.0.0', undefined, { prerelease: true }),
        release('v2.1.0-rc.1'),
        release('v1.0.0'),
      ],
      rule,
    );

    expect(summary.latest?.version).toBe('1.0.0');
    // Draft không được tính; prerelease vẫn là lượt tải thật.
    expect(summary.downloads).toBe(3);
  });

  it('so sánh theo semver, không theo chuỗi (B06)', () => {
    expect(summarizeReleases([release('v1.9.0'), release('v1.10.0')], rule).latest?.version).toBe('1.10.0');
  });

  it('chưa có release thì không có bản mới nhất (B07)', () => {
    expect(summarizeReleases([], rule)).toEqual({ downloads: 0, latest: null });
  });

  it('bản mới nhất không có file khớp thì báo tên repo và tag (B08)', () => {
    const releases = [release('v2.0.0', [['khac.zip', 1]]), release('v1.0.0')];

    expect(() => summarizeReleases(releases, rule)).toThrow(/meomuc\/sample.*v2\.0\.0/);
  });

  it('thiếu digest thì sha256 để trống', () => {
    const noDigest = release('v1.0.0');
    noDigest.assets[0]!.digest = null;

    expect(summarizeReleases([noDigest], rule).latest?.sha256).toBeNull();
  });

  it('link tải trỏ sang repo khác bị từ chối', () => {
    const foreign = release('v1.0.0', undefined, {}, 'nguoi-la/sample');

    expect(() => summarizeReleases([foreign], rule)).toThrow('meomuc/sample');
  });
});

describe('thu thập số liệu', () => {
  it('ghi số liệu từng sản phẩm theo luật release của sản phẩm đó', async () => {
    const product = { slug: 'sample-app', ...rule } as Product;
    const fakeFetch = async () => new Response(JSON.stringify([release('v1.0.0', [['Sample-Setup-1.0.0.exe', 5]])]));

    const stats = await collectStats({ products: [product], fetch: fakeFetch, now: new Date('2026-12-01T00:00:00Z') });

    expect(stats.generatedAt).toBe('2026-12-01T00:00:00.000Z');
    expect(stats.products).toMatchObject([{ slug: 'sample-app', downloads: 5, latest: { version: '1.0.0' } }]);
  });
});

describe('đọc release từ API', () => {
  const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

  it('cộng đủ các trang (B04) và gửi token', async () => {
    const pages = [Array.from({ length: 100 }, (_, i) => release(`v1.0.${i}`)), [release('v2.0.0')]];
    const calls: { url: string; auth: string | null }[] = [];
    const fakeFetch = async (url: string, init?: RequestInit) => {
      calls.push({ url, auth: new Headers(init?.headers).get('authorization') });
      return respond(pages[calls.length - 1]);
    };

    const releases = await fetchReleases('meomuc/sample', { fetch: fakeFetch, token: 't0ken' });

    expect(releases).toHaveLength(101);
    expect(summarizeReleases(releases, rule).downloads).toBe(101);
    expect(calls[1]).toEqual({
      url: 'https://api.github.com/repos/meomuc/sample/releases?per_page=100&page=2',
      auth: 'Bearer t0ken',
    });
  });

  it.each([403, 404, 500])('HTTP %i làm hỏng cả lượt thu thập (B09)', async (status) => {
    const fakeFetch = async () => respond({ message: 'x' }, status);

    await expect(fetchReleases('meomuc/sample', { fetch: fakeFetch })).rejects.toThrow(`HTTP ${status}`);
  });

  it('dữ liệu hỏng cũng làm hỏng (B09)', async () => {
    const fakeFetch = async () => respond([{ tag_name: 1 }]);

    await expect(fetchReleases('meomuc/sample', { fetch: fakeFetch })).rejects.toThrow('meomuc/sample');
  });
});
