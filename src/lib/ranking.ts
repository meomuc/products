import { RANKING_WEIGHTS } from '../config/site.ts';

interface Rankable {
  slug: string;
  downloads: number;
  visits: number | null;
  latest: { date: string } | null;
}

/** Điểm cao trước; bằng điểm thì release mới hơn, rồi `slug`. */
export function rankProducts<T extends Rankable>(
  products: T[],
  weights: { downloads: number; visits: number } = RANKING_WEIGHTS,
): (T & { score: number; rank: number })[] {
  return products
    .map((product) => ({
      ...product,
      score: product.downloads * weights.downloads + (product.visits ?? 0) * weights.visits,
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        (b.latest?.date ?? '').localeCompare(a.latest?.date ?? '') ||
        a.slug.localeCompare(b.slug),
    )
    .map((product, index) => ({ ...product, rank: index + 1 }));
}
