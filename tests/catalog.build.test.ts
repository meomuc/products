import { afterAll, describe, expect, it } from 'vitest';
import { release } from './helpers/releases.ts';
import { buildSite, markdown, sampleProduct, type Site, type SiteInput } from './helpers/site.ts';

const sites: Site[] = [];
const build = async (input: SiteInput) => {
  const site = await buildSite(input);
  sites.push(site);
  return site;
};
afterAll(() => sites.forEach((site) => site.cleanup()));

const releases = { 'meomuc/sample': [release('v1.0.0')], 'meomuc/bi-an': [release('v1.0.0', undefined, {}, 'meomuc/bi-an')] };
const withSecretProduct = (status: 'active' | 'hidden') => ({
  'content/products/sample-app.md': markdown(sampleProduct()),
  'content/products/bi-an.md': markdown(sampleProduct({ name: 'Bí Ẩn', releaseRepo: 'meomuc/bi-an', status })),
  'public/media/bi-an/anh.webp': 'x',
});

const everything = (site: Site) => site.listFiles().map((file) => site.read(file)).join('\n');

describe('ẩn và hiện sản phẩm', () => {
  it('sản phẩm ẩn không có trong HTML, sitemap, stats.json và không có trang riêng (B01)', async () => {
    const site = await build({ files: withSecretProduct('hidden'), releases });

    expect(site.ok, site.log).toBe(true);
    expect(site.exists('bi-an/index.html')).toBe(false);
    expect(site.exists('media/bi-an/anh.webp')).toBe(false);
    expect(everything(site)).not.toContain('Bí Ẩn');
    expect(everything(site)).not.toContain('bi-an');
    expect(site.read('sitemap.xml')).toContain('https://meomuc.github.io/products/sample-app/');
  });

  it('bật lại thì hiện đủ trở lại (B02)', async () => {
    const site = await build({ files: withSecretProduct('active'), releases });

    expect(site.ok, site.log).toBe(true);
    expect(site.read('index.html')).toContain('Bí Ẩn');
    expect(site.exists('bi-an/index.html')).toBe(true);
    expect(site.exists('media/bi-an/anh.webp')).toBe(true);
    expect(site.read('sitemap.xml')).toContain('/products/bi-an/');
    expect(JSON.parse(site.read('stats.json')).products.map((p: { slug: string }) => p.slug)).toContain('bi-an');
  });

  it('không có sản phẩm nào thì nói rõ', async () => {
    const site = await build({ files: {}, releases: {} });

    expect(site.ok, site.log).toBe(true);
    expect(site.read('index.html')).toContain('Chưa có sản phẩm nào');
  });
});
