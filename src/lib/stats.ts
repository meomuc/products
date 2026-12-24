import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { LatestRelease } from './releases.ts';

export interface ProductStats {
  slug: string;
  visits: number | null;
  downloads: number;
  score: number;
  rank: number;
  latest: LatestRelease | null;
}

export interface Stats {
  generatedAt: string;
  analyticsStale: boolean;
  totalVisits: number | null;
  products: ProductStats[];
}

export const statsFile = (env: NodeJS.ProcessEnv = process.env) => join(env.SHOWCASE_DATA_DIR ?? 'data', 'stats.json');

/** `null` khi chưa thu thập (ví dụ `astro dev`): trang không hiện số liệu thay vì hiện số giả. */
export function loadStats(path = statsFile()): Stats | null {
  return existsSync(path) ? (JSON.parse(readFileSync(path, 'utf8')) as Stats) : null;
}
