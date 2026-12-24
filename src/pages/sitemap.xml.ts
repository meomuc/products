import { loadContent, visibleProducts } from '../lib/content.ts';
import { withBase } from '../lib/urls.ts';

export function GET({ site }: { site: URL }): Response {
  const paths = ['/', ...visibleProducts(loadContent()).map((product) => `${product.slug}/`)];
  const urls = paths.map((path) => `  <url><loc>${new URL(withBase(path), site)}</loc></url>`).join('\n');
  return new Response(
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`,
    { headers: { 'content-type': 'application/xml' } },
  );
}
