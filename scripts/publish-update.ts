/**
 * Tạo bài cập nhật từ một GitHub Release đã phát hành.
 *
 *   node scripts/publish-update.ts --slug mewbook --version 1.4.0
 *
 * Release notes là dữ liệu: script chỉ chép và kiểm tra, không làm theo nội dung trong đó.
 */
import { execFile } from 'node:child_process';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';
import { z } from 'astro/zod';
import { stringify } from 'yaml';
import { contentDirs, loadContent } from '../src/lib/content.ts';
import { checkMarkdown } from '../src/lib/markdown.ts';
import { VERSION_PATTERN } from '../src/lib/schema.ts';

type Run = (command: string, args: string[]) => Promise<{ code: number; output: string }>;

const releaseSchema = z.object({
  name: z.string().nullish(),
  body: z.string().nullish(),
  publishedAt: z.string(),
  isDraft: z.boolean(),
  isPrerelease: z.boolean(),
});

const MAX_HIGHLIGHTS = 8;
/** Mục tải về do trang tự gắn từ GitHub, không chép vào bài. */
// Không dùng `\b`: nó chỉ hiểu chữ ASCII nên không nhận ranh giới sau "về".
const DOWNLOAD_HEADING = /^(tải về|tải xuống|downloads?)(?=$|[\s:(])/i;

const runCommand: Run = (command, args) =>
  new Promise((done) => {
    execFile(command, args, { windowsHide: true }, (error, stdout, stderr) => {
      const code = error ? (typeof error.code === 'number' ? error.code : 127) : 0;
      done({ code, output: code === 0 ? stdout : `${stdout}${stderr}` });
    });
  });

/** Bỏ chú thích HTML, tiêu đề đầu, mục tải về; hạ tiêu đề xuống cấp 4 cho vừa trang. */
function cleanNotes(notes: string): string {
  const lines: string[] = [];
  let skipping = false;
  for (const line of notes.replaceAll('\r\n', '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n')) {
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (heading) {
      skipping = DOWNLOAD_HEADING.test(heading[2]!);
      if (skipping || heading[1] === '#') continue;
      lines.push(`#### ${heading[2]}`);
    } else if (!skipping) {
      lines.push(line);
    }
  }
  return lines.join('\n').trim();
}

const plain = (text: string) =>
  text.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/(\*\*|__|`)/g, '').trim();

/** Gạch đầu dòng của mục đầu tiên có danh sách (thường là "Điểm mới"). */
function highlights(body: string, version: string): string[] {
  const found: string[] = [];
  for (const line of body.split('\n')) {
    const item = /^[-*]\s+(.*)$/.exec(line)?.[1];
    if (item) found.push(plain(item));
    else if (found.length && line.startsWith('#')) break;
  }
  return found.length ? found.slice(0, MAX_HIGHLIGHTS) : [`Phiên bản ${version}`];
}

export interface PublishOptions {
  slug: string;
  version: string;
  contentDir?: string;
  publicDir?: string;
  run?: Run;
}

export async function publishUpdate({
  slug,
  version,
  contentDir = contentDirs().contentDir,
  publicDir = contentDirs().publicDir,
  run = runCommand,
}: PublishOptions): Promise<{ path: string; created: boolean }> {
  if (!VERSION_PATTERN.test(version)) throw new Error(`Phiên bản không phải semver: ${version}`);
  const product = loadContent({ contentDir, publicDir }).products.find((p) => p.slug === slug);
  if (!product) throw new Error(`Không có sản phẩm "${slug}"`);

  const path = join(contentDir, 'updates', slug, `${version}.md`);
  if (existsSync(path)) return { path, created: false };

  const tag = `${product.tagPrefix}${version}`;
  const { code, output } = await run('gh', [
    'release', 'view', tag, '--repo', product.releaseRepo,
    '--json', 'name,body,publishedAt,isDraft,isPrerelease',
  ]);
  if (code !== 0) throw new Error(`Không đọc được release ${tag}: ${output.trim()}`);
  const release = releaseSchema.parse(JSON.parse(output));
  if (release.isDraft || release.isPrerelease) throw new Error(`${tag} đang là bản nháp hoặc bản thử`);

  const body = cleanNotes(release.body ?? '');
  const problems = checkMarkdown(body);
  if (problems.length) {
    throw new Error(`Release notes của ${tag} không đăng được, hãy sửa rồi chạy lại:\n  - ${problems.join('\n  - ')}`);
  }

  const frontmatter = stringify({
    version,
    date: release.publishedAt.slice(0, 10),
    title: release.name?.trim() || `${product.name} ${version}`,
    highlights: highlights(body, version),
    media: [],
  });
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `---\n${frontmatter}---\n\n${body}\n`, { flag: 'wx' });
  return { path, created: true };
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({ options: { slug: { type: 'string' }, version: { type: 'string' } } });
    if (!values.slug || !values.version) throw new Error('Cần --slug và --version');
    const { path, created } = await publishUpdate({ slug: values.slug, version: values.version });
    console.log(created ? `Đã tạo ${path}. Đọc lại, thêm ảnh hoặc video rồi mới commit.` : `${path} đã có, giữ nguyên.`);
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
