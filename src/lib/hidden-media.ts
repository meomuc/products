import { rm } from 'node:fs/promises';
import type { AstroIntegration } from 'astro';
import { loadContent } from './content.ts';

/**
 * Astro chép cả `public/` vào bản build, nên ảnh và video của sản phẩm ẩn phải được gỡ khỏi `dist/`.
 * Quy ước: media của một sản phẩm nằm trong `public/media/<slug>/`.
 */
export const dropHiddenMedia = (): AstroIntegration => ({
  name: 'drop-hidden-media',
  hooks: {
    'astro:build:done': async ({ dir }) => {
      for (const { slug, status } of loadContent().products) {
        if (status === 'hidden') await rm(new URL(`media/${slug}/`, dir), { recursive: true, force: true });
      }
    },
  },
});
