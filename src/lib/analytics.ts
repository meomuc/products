/**
 * Lượt truy cập từ GoatCounter (https://www.goatcounter.com/api.json).
 * Giới hạn 4 request/giây; phân trang bằng `more` và `exclude_paths`.
 */
import { z } from 'astro/zod';
import type { Fetch } from './releases.ts';

const FIRST_DAY = '2026-01-01T00:00:00Z';
const REQUEST_GAP_MS = 260;
const MAX_PAGES = 50;

const hitsSchema = z.object({
  more: z.boolean().default(false),
  hits: z.array(z.object({ path_id: z.number(), path: z.string(), count: z.number().nonnegative() })),
});
const totalSchema = z.object({ total: z.number().nonnegative() });

export interface AnalyticsOptions {
  code: string;
  token: string;
  fetch?: Fetch;
  now?: Date;
  wait?: (ms: number) => Promise<unknown>;
}

export interface Visits {
  total: number;
  byPath: Map<string, number>;
}

export async function fetchVisits({
  code,
  token,
  fetch = globalThis.fetch as Fetch,
  now = new Date(),
  wait = (ms) => new Promise((done) => setTimeout(done, ms)),
}: AnalyticsOptions): Promise<Visits> {
  if (!token) throw new Error('Thiếu GOATCOUNTER_API_TOKEN');
  const end = `${now.toISOString().slice(0, 13)}:00:00Z`;

  const get = async <T>(path: string, params: [string, string][], schema: z.ZodType<T>): Promise<T> => {
    const query = new URLSearchParams([['start', FIRST_DAY], ['end', end], ...params]);
    const response = await fetch(`https://${code}.goatcounter.com/api/v0/${path}?${query}`, {
      headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json' },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`GoatCounter trả HTTP ${response.status}`);
    await wait(REQUEST_GAP_MS);
    return schema.parse(await response.json());
  };

  const byPath = new Map<string, number>();
  const seen: number[] = [];
  for (let page = 0; page < MAX_PAGES; page++) {
    const excluded = seen.map((id): [string, string] => ['exclude_paths', String(id)]);
    const { hits, more } = await get('stats/hits', [['limit', '100'], ...excluded], hitsSchema);
    for (const hit of hits) {
      byPath.set(hit.path, (byPath.get(hit.path) ?? 0) + hit.count);
      seen.push(hit.path_id);
    }
    if (!more || hits.length === 0) break;
  }
  const { total } = await get('stats/total', [], totalSchema);
  return { total, byPath };
}

type PreviousStats = z.infer<typeof previousSchema>;

const previousSchema = z.object({
  totalVisits: z.number().nonnegative().nullable(),
  products: z.array(z.object({ slug: z.string(), visits: z.number().nonnegative().nullable() })),
});

/** `stats.json` của bản đang chạy, dùng khi GoatCounter lỗi. `null` nếu không đọc được. */
export async function fetchPreviousStats(
  url: string,
  fetch: Fetch = globalThis.fetch as Fetch,
): Promise<PreviousStats | null> {
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return previousSchema.parse(await response.json());
  } catch (error) {
    console.warn(`Không đọc được số liệu cũ ở ${url}: ${(error as Error).message}`);
    return null;
  }
}
