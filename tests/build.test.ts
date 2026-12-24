import { afterAll, describe, expect, it } from 'vitest';
import { brokenInternalLinks, buildSite, markdown, sampleProduct, type Site } from './helpers/site.ts';

const sites: Site[] = [];
const build = async (...args: Parameters<typeof buildSite>) => {
  const site = await buildSite(...args);
  sites.push(site);
  return site;
};
afterAll(() => sites.forEach((site) => site.cleanup()));

describe('build nội dung thật', () => {
  it('đưa MewBook lên trang chủ và trang riêng', async () => {
    const site = await build();

    expect(site.ok, site.log).toBe(true);
    expect(site.read('index.html')).toContain('MewBook');
    expect(site.read('mewbook/index.html')).toContain('<h1>MewBook</h1>');
  });

  it('không có link hay asset nội bộ bị 404 dưới base /products/ (B15)', async () => {
    const site = await build();

    expect(site.ok, site.log).toBe(true);
    expect(brokenInternalLinks(site)).toEqual([]);
  });
});

describe('frontmatter sản phẩm', () => {
  it('thiếu trường bắt buộc thì build đỏ, nêu đúng file và trường', async () => {
    const site = await build({
      files: {
        'content/products/sample-app.md': markdown(sampleProduct({ license: undefined })),
      },
    });

    expect(site.ok).toBe(false);
    expect(site.log).toContain('products/sample-app.md');
    expect(site.log).toContain('license');
  });
});
