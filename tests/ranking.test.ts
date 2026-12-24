import { describe, expect, it } from 'vitest';
import { collectStats } from '../scripts/collect-stats.ts';
import { fetchVisits } from '../src/lib/analytics.ts';
import type { Product } from '../src/lib/content.ts';
import { rankProducts } from '../src/lib/ranking.ts';
import type { Stats } from '../src/lib/stats.ts';
import { release } from './helpers/releases.ts';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const noWait = async () => {};

const product = (slug: string) =>
  ({ slug, releaseRepo: `meomuc/${slug}`, tagPrefix: 'v', assetPattern: 'Sample-Setup-*.exe' }) as Product;

const entry = (slug: string, downloads: number, visits: number | null, date: string | null = null) => ({
  slug,
  downloads,
  visits,
  latest: date ? { version: '1.0.0', date, name: 'a.exe', url: 'https://x', size: 1, sha256: null } : null,
});

describe('xếp hạng', () => {
  it('điểm = lượt tải × 5 + lượt truy cập', () => {
    const ranked = rankProducts([entry('a', 1, 100), entry('b', 30, 0)]);

    expect(ranked.map((p) => [p.slug, p.score, p.rank])).toEqual([
      ['b', 150, 1],
      ['a', 105, 2],
    ]);
  });

  it('bằng điểm thì release mới hơn đứng trước, rồi theo slug (B12)', () => {
    const entries = [entry('c', 2, 0), entry('b', 2, 0, '2026-01-01'), entry('d', 2, 0, '2026-05-01'), entry('a', 2, 0)];

    expect(rankProducts(entries).map((p) => p.slug)).toEqual(['d', 'b', 'a', 'c']);
    expect(rankProducts([...entries].reverse()).map((p) => p.slug)).toEqual(['d', 'b', 'a', 'c']);
  });

  it('trọng số đổi được', () => {
    const ranked = rankProducts([entry('a', 1, 100), entry('b', 30, 0)], { downloads: 1, visits: 1 });

    expect(ranked[0]?.slug).toBe('a');
  });
});

describe('đọc GoatCounter', () => {
  it('gửi token, lấy từ đầu, đọc hết các trang theo exclude_paths', async () => {
    const calls: URL[] = [];
    const fakeFetch = async (url: string, init?: RequestInit) => {
      calls.push(new URL(url));
      expect(new Headers(init?.headers).get('authorization')).toBe('Bearer k');
      if (url.includes('/stats/total')) return json({ total: 12 });
      return url.includes('exclude_paths=1')
        ? json({ more: false, hits: [{ path_id: 2, path: '/products/b/', count: 4 }] })
        : json({ more: true, hits: [{ path_id: 1, path: '/products/a/', count: 7 }] });
    };

    const visits = await fetchVisits({ code: 'abc', token: 'k', fetch: fakeFetch, wait: noWait });

    expect(visits.total).toBe(12);
    expect([...visits.byPath]).toEqual([
      ['/products/a/', 7],
      ['/products/b/', 4],
    ]);
    expect(calls[0]?.host).toBe('abc.goatcounter.com');
    expect(calls[0]?.searchParams.get('start')).toBe('2026-01-01T00:00:00Z');
    expect(calls[0]?.searchParams.get('limit')).toBe('100');
  });
});

describe('số liệu truy cập trong lượt thu thập', () => {
  const previous: Stats = {
    generatedAt: '2026-11-01T00:00:00.000Z',
    analyticsStale: false,
    totalVisits: 90,
    products: [{ slug: 'a', visits: 40, downloads: 1, score: 45, rank: 1, latest: null }],
  };

  const collect = (goatCounter: () => Response, old: () => Response) =>
    collectStats({
      products: [product('a')],
      analytics: { code: 'abc', token: 'k', wait: noWait },
      previousUrl: 'https://site.test/stats.json',
      fetch: async (url) => {
        if (url.includes('api.github.com')) return json([release('v1.0.0', [['Sample-Setup-1.0.0.exe', 2]], {}, 'meomuc/a')]);
        if (url.includes('goatcounter.com')) return goatCounter();
        return old();
      },
    });

  it('GoatCounter trả số thì dùng số đó', async () => {
    const stats = await collect(
      () => json({ total: 8, more: false, hits: [{ path_id: 1, path: '/products/a/', count: 8 }] }),
      () => json(previous),
    );

    expect(stats).toMatchObject({ analyticsStale: false, totalVisits: 8 });
    expect(stats.products[0]).toMatchObject({ visits: 8, score: 18, rank: 1 });
  });

  it('GoatCounter lỗi thì dùng số của bản đang chạy (B10)', async () => {
    const stats = await collect(() => json({}, 500), () => json(previous));

    expect(stats).toMatchObject({ analyticsStale: true, totalVisits: 90 });
    expect(stats.products[0]).toMatchObject({ visits: 40, downloads: 2, score: 50 });
  });

  it('GoatCounter lỗi và chưa có số cũ thì để trống, không ghi 0 (B11)', async () => {
    const stats = await collect(() => json({}, 500), () => json({}, 404));

    expect(stats.totalVisits).toBeNull();
    expect(stats.products[0]?.visits).toBeNull();
  });

  it('chưa cấu hình GoatCounter thì không gọi', async () => {
    const stats = await collectStats({
      products: [product('a')],
      fetch: async (url) => {
        expect(url).toContain('api.github.com');
        return json([]);
      },
    });

    expect(stats).toMatchObject({ analyticsStale: false, totalVisits: null });
  });
});
