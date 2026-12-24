import { defineConfig } from 'astro/config';
import { dropHiddenMedia } from './src/lib/hidden-media.ts';

export default defineConfig({
  site: 'https://meomuc.github.io',
  base: '/products/',
  trailingSlash: 'always',
  integrations: [dropHiddenMedia()],
  // Các biến SHOWCASE_* chỉ dùng để test build trên nội dung mẫu.
  publicDir: process.env.SHOWCASE_PUBLIC_DIR ?? './public',
  outDir: process.env.SHOWCASE_OUT_DIR ?? './dist',
});
