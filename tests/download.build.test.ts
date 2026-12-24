import { afterAll, describe, expect, it } from 'vitest';
import { release } from './helpers/releases.ts';
import { brokenInternalLinks, buildSite, markdown, sampleProduct, type Site, type SiteInput } from './helpers/site.ts';

const sites: Site[] = [];
const build = async (input: SiteInput) => {
  const site = await buildSite(input);
  sites.push(site);
  return site;
};
afterAll(() => sites.forEach((site) => site.cleanup()));

const files = { 'content/products/sample-app.md': markdown(sampleProduct()) };

describe('nút tải', () => {
  it('hiện phiên bản, dung lượng, SHA-256, lượt tải và link đúng file', async () => {
    const site = await build({
      files,
      releases: { 'meomuc/sample': [release('v1.4.0', [['Sample-Setup-1.4.0.exe', 13]])] },
    });

    expect(site.ok, site.log).toBe(true);
    const page = site.read('sample-app/index.html');
    expect(page).toContain('href="https://github.com/meomuc/sample/releases/download/v1.4.0/Sample-Setup-1.4.0.exe"');
    expect(page).toContain('Tải bản 1.4.0');
    expect(page).toContain('100,6 MB');
    expect(page).toContain('ab'.repeat(32));
    expect(page).toContain('13 lượt tải');
    expect(page).not.toContain('api.github.com');
    expect(brokenInternalLinks(site)).toEqual([]);

    const stats = JSON.parse(site.read('stats.json'));
    expect(stats.products[0]).toMatchObject({ slug: 'sample-app', downloads: 13, latest: { version: '1.4.0' } });
  });

  it('chưa có release thì hiện "Sắp phát hành", không có nút tải (B07)', async () => {
    const site = await build({ files, releases: { 'meomuc/sample': [] } });

    expect(site.ok, site.log).toBe(true);
    const page = site.read('sample-app/index.html');
    expect(page).toContain('Sắp phát hành');
    expect(page).not.toContain('/releases/download/');
  });

  it('API lỗi thì build đỏ và không xuất bản gì (B09)', async () => {
    const site = await build({ files, releases: { 'meomuc/sample': 500 } });

    expect(site.ok).toBe(false);
    expect(site.log).toContain('HTTP 500');
    expect(site.exists('index.html')).toBe(false);
  });
});
