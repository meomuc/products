import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { dirname, extname, join, relative, resolve } from 'node:path';
import { stringify } from 'yaml';

export const ROOT = resolve(import.meta.dirname, '../..');
const TMP = join(ROOT, '.tmp-tests');

export type Frontmatter = Record<string, unknown>;

export function sampleProduct(overrides: Frontmatter = {}): Frontmatter {
  return {
    name: 'Sample App',
    tagline: 'Một ứng dụng mẫu để kiểm thử',
    category: 'tool',
    status: 'active',
    platforms: ['windows'],
    releaseRepo: 'meomuc/sample',
    tagPrefix: 'v',
    assetPattern: 'Sample-Setup-*.exe',
    license: 'MIT',
    ...overrides,
  };
}

export function markdown(frontmatter: Frontmatter, body = 'Mô tả mẫu.'): string {
  return `---\n${stringify(frontmatter)}---\n\n${body}\n`;
}

export interface SiteInput {
  /** Bỏ trống thì build nội dung thật của repo. */
  files?: Record<string, string | Buffer>;
  env?: Record<string, string>;
  /** GitHub API giả theo repo (số = mã lỗi HTTP). Có giá trị thì chạy thu thập số liệu trước khi build. */
  releases?: Record<string, unknown[] | number>;
}

async function fakeGitHub(releases: NonNullable<SiteInput['releases']>) {
  const server = createServer((request, response) => {
    const url = new URL(request.url ?? '/', 'http://localhost');
    const repo = /^\/repos\/(.+)\/releases$/.exec(url.pathname)?.[1] ?? '';
    const answer = releases[repo] ?? 404;
    const page = Number(url.searchParams.get('page') ?? 1);
    response.writeHead(typeof answer === 'number' ? answer : 200, { 'content-type': 'application/json' });
    response.end(JSON.stringify(typeof answer === 'number' ? { message: 'error' } : answer.slice((page - 1) * 100, page * 100)));
  });
  await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
  return server;
}

export interface Site {
  ok: boolean;
  log: string;
  dist: string;
  read(path: string): string;
  exists(path: string): boolean;
  listFiles(): string[];
  cleanup(): void;
}

function run(args: string[], env: NodeJS.ProcessEnv): Promise<{ code: number; log: string }> {
  return new Promise((done) => {
    const child = spawn(process.execPath, args, { cwd: ROOT, env });
    let log = '';
    child.stdout.on('data', (chunk) => (log += chunk));
    child.stderr.on('data', (chunk) => (log += chunk));
    child.on('close', (code) => done({ code: code ?? 1, log }));
  });
}

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? walk(path) : [path];
  });
}

export async function buildSite(input: SiteInput = {}): Promise<Site> {
  mkdirSync(TMP, { recursive: true });
  const work = mkdtempSync(join(TMP, 'site-'));
  const dist = join(work, 'dist');
  // Vitest đặt sẵn BASE_URL, NODE_ENV... và Vite của tiến trình con sẽ đọc nhầm chúng.
  const inherited = Object.fromEntries(
    Object.entries(process.env).filter(([key]) => !/^(BASE_URL|MODE|DEV|PROD|SSR|NODE_ENV|TEST|VITEST.*)$/.test(key)),
  );
  const env: NodeJS.ProcessEnv = {
    ...inherited,
    ASTRO_TELEMETRY_DISABLED: '1',
    SHOWCASE_DATA_DIR: join(work, 'data'),
    SHOWCASE_OUT_DIR: dist,
    GITHUB_TOKEN: '',
    GOATCOUNTER_API_TOKEN: '',
    ...input.env,
  };

  if (input.files) {
    env.SHOWCASE_CONTENT_DIR = join(work, 'content');
    env.SHOWCASE_PUBLIC_DIR = join(work, 'public');
    mkdirSync(join(work, 'content', 'products'), { recursive: true });
    mkdirSync(join(work, 'public'), { recursive: true });
    for (const [path, data] of Object.entries(input.files)) {
      const target = join(work, path);
      mkdirSync(dirname(target), { recursive: true });
      writeFileSync(target, data);
    }
  }

  let result = { code: 0, log: '' };
  if (input.releases) {
    const server = await fakeGitHub(input.releases);
    const { port } = server.address() as AddressInfo;
    result = await run(['scripts/collect-stats.ts'], { ...env, SHOWCASE_GITHUB_API: `http://127.0.0.1:${port}` });
    server.close();
  }
  if (result.code === 0) {
    const build = await run(['node_modules/astro/bin/astro.mjs', 'build'], env);
    result = { code: build.code, log: result.log + build.log };
  }

  return {
    ok: result.code === 0,
    log: result.log,
    dist,
    read: (path) => readFileSync(join(dist, path), 'utf8'),
    exists: (path) => existsSync(join(dist, path)),
    listFiles: () => walk(dist).map((path) => relative(dist, path).replaceAll('\\', '/')),
    cleanup: () => rmSync(work, { recursive: true, force: true }),
  };
}

/** Mọi href/src nội bộ phải nằm dưới base và trỏ tới file có thật (B15). */
export function brokenInternalLinks(site: Site, base = '/products/'): string[] {
  const broken: string[] = [];
  const references = { '.html': /\s(?:href|src|poster)="([^"]*)"/g, '.css': /url\(\s*["']?([^"')]+)/g };
  for (const file of site.listFiles()) {
    const pattern = references[extname(file) as keyof typeof references];
    if (!pattern) continue;
    for (const [, url] of site.read(file).matchAll(pattern)) {
      if (!url || /^(https:|mailto:|data:|#)/.test(url)) continue;
      const path = url.split(/[?#]/)[0] ?? '';
      if (!path.startsWith(base)) {
        broken.push(`${file}: ${url}`);
        continue;
      }
      const target = path.slice(base.length);
      const candidates = [target, join(target, 'index.html')].filter(Boolean);
      if (!candidates.some((c) => site.exists(c) && statSync(join(site.dist, c)).isFile())) {
        broken.push(`${file}: ${url}`);
      }
    }
  }
  return broken;
}
