/** Thu thập số liệu release của các sản phẩm đang hiện và ghi `data/stats.json`. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { BASE_PATH, SITE, goatCounterCode } from '../src/config/site.ts';
import { fetchPreviousStats, fetchVisits, type AnalyticsOptions } from '../src/lib/analytics.ts';
import { loadContent, visibleProducts, type Product } from '../src/lib/content.ts';
import { rankProducts } from '../src/lib/ranking.ts';
import { fetchReleases, summarizeReleases, type Fetch } from '../src/lib/releases.ts';
import { statsFile, type Stats } from '../src/lib/stats.ts';

export interface CollectOptions {
  products: Product[];
  fetch?: Fetch;
  apiUrl?: string;
  token?: string;
  now?: Date;
  /** Bỏ trống khi chưa cấu hình GoatCounter. */
  analytics?: Pick<AnalyticsOptions, 'code' | 'token' | 'wait'>;
  previousUrl?: string;
}

/** Đường dẫn GoatCounter ghi nhận cho trang của một sản phẩm. */
const productPath = (slug: string) => `${BASE_PATH}${slug}/`;

/** GoatCounter lỗi không làm hỏng build: dùng số của bản đang chạy, không có thì để `null`. */
async function collectVisits({ fetch, analytics, previousUrl, now }: CollectOptions) {
  const unknown = { stale: false, total: null as number | null, of: (_slug: string): number | null => null };
  if (!analytics) return unknown;
  try {
    const visits = await fetchVisits({ ...analytics, fetch, now });
    return { stale: false, total: visits.total, of: (slug: string) => visits.byPath.get(productPath(slug)) ?? 0 };
  } catch (error) {
    console.warn(`Không lấy được lượt truy cập: ${(error as Error).message}`);
    const previous = previousUrl ? await fetchPreviousStats(previousUrl, fetch) : null;
    if (!previous) return unknown;
    return {
      stale: true,
      total: previous.totalVisits,
      of: (slug: string) => previous.products.find((p) => p.slug === slug)?.visits ?? null,
    };
  }
}

/** Một repo không đọc được là cả lượt thất bại, để bản đang chạy được giữ nguyên. */
export async function collectStats(options: CollectOptions): Promise<Stats> {
  const { products, fetch, apiUrl, token, now = new Date() } = options;
  const summaries = [];
  for (const product of products) {
    const releases = await fetchReleases(product.releaseRepo, { fetch, apiUrl, token });
    summaries.push({ slug: product.slug, ...summarizeReleases(releases, product) });
  }
  const visits = await collectVisits({ ...options, now });
  return {
    generatedAt: now.toISOString(),
    analyticsStale: visits.stale,
    totalVisits: visits.total,
    products: rankProducts(summaries.map((summary) => ({ ...summary, visits: visits.of(summary.slug) }))),
  };
}

/* v8 ignore start -- điểm vào dòng lệnh: chạy ở tiến trình con nên coverage không thấy */
if (import.meta.main) {
  try {
    const stats = await collectStats({
      products: visibleProducts(loadContent()),
      apiUrl: process.env.SHOWCASE_GITHUB_API || undefined,
      token: process.env.GITHUB_TOKEN,
      analytics: goatCounterCode()
        ? { code: goatCounterCode()!, token: process.env.GOATCOUNTER_API_TOKEN ?? '' }
        : undefined,
      previousUrl: `${SITE.url}stats.json`,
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
/* v8 ignore stop */
