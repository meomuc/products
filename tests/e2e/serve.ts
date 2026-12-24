/** Build site từ nội dung mẫu + API giả rồi phục vụ dưới `/products/` cho Playwright. */
import { createHash } from 'node:crypto';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { release } from '../helpers/releases.ts';
import { ROOT, buildSite, markdown, sampleProduct } from '../helpers/site.ts';

const real = (path: string) => readFileSync(join(ROOT, path));

// Ảnh PNG 1x1 đứng thay mã QR: test không dùng mã QR thật.
const fakeQr = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

const site = await buildSite({
  files: {
    'public/donate/qr.png': fakeQr,
    'content/donate.json': JSON.stringify({
      recipient: 'Người Nhận Thử',
      qrSha256: createHash('sha256').update(fakeQr).digest('hex'),
    }),
    'content/products/mewbook.md': real('src/content/products/mewbook.md'),
    'content/products/so-tay.md': markdown(
      sampleProduct({ name: 'Sổ Tay', category: 'utility', releaseRepo: 'meomuc/so-tay' }),
    ),
    'content/products/an-di.md': markdown(sampleProduct({ name: 'Ẩn Đi', status: 'hidden' })),
    'content/updates/mewbook/1.4.0.md': real('src/content/updates/mewbook/1.4.0.md'),
    'public/media/mewbook/cover.webp': real('public/media/mewbook/cover.webp'),
    'public/media/mewbook/trang-dau.webp': real('public/media/mewbook/trang-dau.webp'),
  },
  releases: {
    'meomuc/mewbook': [release('v1.4.0', [['MewBook-Setup-1.4.0.exe', 13]], {}, 'meomuc/mewbook')],
    'meomuc/so-tay': [],
  },
  // Mã giả: chỉ để trang có snippet đếm, test sẽ chặn request tới GoatCounter.
  env: { SHOWCASE_GOATCOUNTER_CODE: 'site-thu' },
});
if (!site.ok) throw new Error(site.log);

const TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

createServer((request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? '/', 'http://localhost').pathname);
  let file = join(site.dist, normalize(path.replace(/^\/products\//, '')));
  if (path.startsWith('/products/') && file.startsWith(site.dist) && existsSync(file)) {
    if (statSync(file).isDirectory()) file = join(file, 'index.html');
    response.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
    createReadStream(file).pipe(response);
    return;
  }
  response.writeHead(404).end();
}).listen(4399, '127.0.0.1');

process.on('SIGTERM', () => {
  site.cleanup();
  process.exit(0);
});
