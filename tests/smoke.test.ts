import { describe, expect, it } from 'vitest';
import { smoke } from '../scripts/smoke.ts';

const SITE = 'https://site.test/products/';
const DOWNLOAD = 'https://github.com/meomuc/sample/releases/download/v1.0.0/a.exe';
const sitemap = `<urlset><url><loc>${SITE}</loc></url><url><loc>${SITE}a/</loc></url></urlset>`;
const stats = { generatedAt: '2026-12-01T00:00:00Z', analyticsStale: false, totalVisits: null,
  products: [{ slug: 'a', visits: null, downloads: 1, score: 5, rank: 1, latest: { version: '1.0.0', url: DOWNLOAD } }] };

function site(overrides: Record<string, [number, string?]> = {}) {
  const pages: Record<string, [number, string?]> = {
    [SITE]: [200],
    [`${SITE}a/`]: [200],
    [`${SITE}sitemap.xml`]: [200, sitemap],
    [`${SITE}stats.json`]: [200, JSON.stringify(stats)],
    [DOWNLOAD]: [302],
    ...overrides,
  };
  const calls: string[] = [];
  const fetch = async (url: string, init?: RequestInit) => {
    calls.push(`${init?.method ?? 'GET'} ${url}`);
    const [status, body] = pages[url] ?? [404];
    return new Response(body ?? null, { status });
  };
  return { fetch, calls };
}

describe('kiểm tra sau deploy (T6)', () => {
  it('đạt khi mọi trang trả 200 và link tải trả 302, không tải file về', async () => {
    const fake = site();

    expect(await smoke(SITE, { fetch: fake.fetch })).toEqual([]);
    expect(fake.calls).toContain(`HEAD ${DOWNLOAD}`);
    expect(fake.calls).not.toContain(`GET ${DOWNLOAD}`);
  });

  it.each([
    ['trang sản phẩm mất', { [`${SITE}a/`]: [404] }, `${SITE}a/`],
    ['link tải hỏng', { [DOWNLOAD]: [404] }, DOWNLOAD],
    ['sitemap mất', { [`${SITE}sitemap.xml`]: [500] }, 'sitemap.xml'],
    ['stats.json sai cấu trúc', { [`${SITE}stats.json`]: [200, '{"products":1}'] }, 'stats.json'],
  ] as [string, Record<string, [number, string?]>, string][])('%s thì báo lỗi', async (_label, overrides, named) => {
    const problems = await smoke(SITE, { fetch: site(overrides).fetch });

    expect(problems.join('\n')).toContain(named);
  });
});
