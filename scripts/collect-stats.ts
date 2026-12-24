/** Thu thập số liệu release của các sản phẩm đang hiện và ghi `data/stats.json`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { loadContent, visibleProducts, type Product } from '../src/lib/content.ts';
import { fetchReleases, summarizeReleases, type Fetch } from '../src/lib/releases.ts';
import { statsFile, type Stats } from '../src/lib/stats.ts';

export interface CollectOptions {
  products: Product[];
  fetch?: Fetch;
  apiUrl?: string;
  token?: string;
  now?: Date;
}

/** Một repo không đọc được là cả lượt thất bại, để bản đang chạy được giữ nguyên. */
export async function collectStats({ products, fetch, apiUrl, token, now = new Date() }: CollectOptions): Promise<Stats> {
  const results = [];
  for (const product of products) {
    const releases = await fetchReleases(product.releaseRepo, { fetch, apiUrl, token });
    const summary = summarizeReleases(releases, product);
    results.push({ slug: product.slug, visits: null, score: 0, rank: 0, ...summary });
  }
  return { generatedAt: now.toISOString(), analyticsStale: false, totalVisits: null, products: results };
}

if (import.meta.main) {
  try {
    const stats = await collectStats({
      products: visibleProducts(loadContent()),
      apiUrl: process.env.SHOWCASE_GITHUB_API || undefined,
      token: process.env.GITHUB_TOKEN,
    });
    const target = statsFile();
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, `${JSON.stringify(stats, null, 2)}\n`);
    console.log(`Đã ghi số liệu của ${stats.products.length} sản phẩm vào ${target}`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
