/**
 * Kiểm tra site thật sau deploy: mọi trang trả 200, mọi link tải trả 200 hoặc 302, `stats.json` đúng cấu trúc.
 * Link tải chỉ gửi HEAD để không làm tăng lượt tải.
 *
 *   node scripts/smoke.ts [url]
 */
import { z } from 'astro/zod';
import { SITE } from '../src/config/site.ts';
import type { Fetch } from '../src/lib/releases.ts';

const statsSchema = z.object({
  generatedAt: z.iso.datetime(),
  analyticsStale: z.boolean(),
  totalVisits: z.number().nullable(),
  products: z.array(
    z.object({
      slug: z.string(),
      downloads: z.number(),
      rank: z.number(),
      latest: z.object({ version: z.string(), url: z.url() }).nullable(),
    }),
  ),
});

export async function smoke(siteUrl: string, { fetch = globalThis.fetch as Fetch } = {}): Promise<string[]> {
  const problems: string[] = [];

  async function check(url: string, expected: number[], init: RequestInit = {}): Promise<Response | null> {
    try {
      const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(30_000), ...init });
      if (expected.includes(response.status)) return response;
      problems.push(`${url}: HTTP ${response.status}`);
    } catch (error) {
      problems.push(`${url}: ${(error as Error).message}`);
    }
    return null;
  }

  await check(siteUrl, [200]);

  const sitemap = await check(`${siteUrl}sitemap.xml`, [200]);
  if (sitemap) {
    const pages = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1]!);
    if (pages.length === 0) problems.push(`${siteUrl}sitemap.xml: không có trang nào`);
    for (const page of pages) if (page !== siteUrl) await check(page, [200]);
  }

  const response = await check(`${siteUrl}stats.json`, [200]);
  if (response) {
    const stats = statsSchema.safeParse(await response.json().catch(() => null));
    if (!stats.success) {
      problems.push(`${siteUrl}stats.json: sai cấu trúc`);
    } else {
      for (const { latest } of stats.data.products) {
        if (latest) await check(latest.url, [200, 302], { method: 'HEAD' });
      }
    }
  }
  return problems;
}

/* v8 ignore start -- điểm vào dòng lệnh: chạy ở tiến trình con nên coverage không thấy */
if (import.meta.main) {
  const url = process.argv[2] ?? SITE.url;
  let problems = await smoke(url);
  // Pages cần một lúc để bản mới tới nơi.
  for (let attempt = 1; problems.length && attempt < 10; attempt++) {
    await new Promise((done) => setTimeout(done, 30_000));
    problems = await smoke(url);
  }
  if (problems.length) {
    console.error(`Kiểm tra ${url} không đạt:\n  - ${problems.join('\n  - ')}`);
    process.exitCode = 1;
  } else {
    console.log(`Kiểm tra ${url} đạt.`);
  }
}
/* v8 ignore stop */
