import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import type { z } from 'astro/zod';
import { MEDIA_LIMITS } from '../config/site.ts';
import { loadDonation, type Donation } from './donate.ts';
import { checkMarkdown, localImages } from './markdown.ts';
import { SLUG_PATTERN, productSchema, updateSchema, type ProductData, type UpdateData } from './schema.ts';

export interface Product extends ProductData {
  slug: string;
  body: string;
}

export interface Update extends UpdateData {
  slug: string;
  body: string;
}

export interface Content {
  products: Product[];
  updates: Update[];
  donation: Donation | null;
}

export class ContentError extends Error {
  constructor(problems: string[]) {
    super(`Nội dung không hợp lệ:\n${problems.map((p) => `  - ${p}`).join('\n')}`);
    this.name = 'ContentError';
  }
}

export function contentDirs(env: NodeJS.ProcessEnv = process.env) {
  return {
    contentDir: env.SHOWCASE_CONTENT_DIR ?? join('src', 'content'),
    publicDir: env.SHOWCASE_PUBLIC_DIR ?? 'public',
  };
}

const markdownFiles = (dir: string) =>
  existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.md')).sort() : [];

/** Đọc một file markdown, ghi lỗi (kèm tên file và trường) vào `problems`. */
function readEntry<T>(
  path: string,
  label: string,
  schema: z.ZodType<T>,
  problems: string[],
): { data: T; body: string } | null {
  const match = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(readFileSync(path, 'utf8'));
  if (!match) {
    problems.push(`${label}: thiếu khối frontmatter`);
    return null;
  }
  const [, header = '', body = ''] = match;
  let raw: unknown;
  try {
    raw = parse(header);
  } catch (error) {
    problems.push(`${label}: YAML sai cú pháp (${(error as Error).message.split('\n')[0]})`);
    return null;
  }
  const bodyProblems = checkMarkdown(body);
  problems.push(...bodyProblems.map((p) => `${label}: thân bài, ${p}`));

  const result = schema.safeParse(raw);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = issue.path.join('.') || '(gốc)';
      problems.push(`${label}: trường "${field}": ${issue.message}`);
    }
    return null;
  }
  return bodyProblems.length ? null : { data: result.data, body: body.trim() };
}

/** Ảnh và video phải có thật và không quá cỡ (B14, B15). */
function checkFile(publicDir: string, src: string, kind: keyof typeof MEDIA_LIMITS, label: string, problems: string[]) {
  const path = join(publicDir, src);
  if (!existsSync(path)) {
    problems.push(`${label}: không tìm thấy file public${src}`);
  } else if (statSync(path).size > MEDIA_LIMITS[kind]) {
    problems.push(`${label}: ${src} lớn hơn ${MEDIA_LIMITS[kind] / 1024} KB`);
  }
}

/** Đọc và kiểm tra toàn bộ nội dung. Ném `ContentError` liệt kê mọi lỗi. */
export function loadContent({ contentDir, publicDir } = contentDirs()): Content {
  const problems: string[] = [];
  const products: Product[] = [];
  const updates: Update[] = [];
  const slugs = new Set<string>();

  for (const name of markdownFiles(join(contentDir, 'products'))) {
    const slug = name.slice(0, -3);
    const label = `products/${name}`;
    slugs.add(slug);
    if (!SLUG_PATTERN.test(slug)) problems.push(`${label}: trường "slug": tên file chỉ gồm a-z, 0-9 và "-"`);
    const entry = readEntry(join(contentDir, 'products', name), label, productSchema, problems);
    if (!entry) continue;
    const images = [entry.data.cover, ...entry.data.screenshots].flatMap((image) => (image ? [image.src] : []));
    for (const src of [...images, ...localImages(entry.body)]) checkFile(publicDir, src, 'image', label, problems);
    products.push({ ...entry.data, slug, body: entry.body });
  }

  const updatesDir = join(contentDir, 'updates');
  for (const slug of existsSync(updatesDir) ? readdirSync(updatesDir).sort() : []) {
    if (!statSync(join(updatesDir, slug)).isDirectory()) continue;
    if (!slugs.has(slug)) problems.push(`updates/${slug}: không có sản phẩm tên "${slug}"`);
    for (const name of markdownFiles(join(updatesDir, slug))) {
      const label = `updates/${slug}/${name}`;
      const entry = readEntry(join(updatesDir, slug, name), label, updateSchema, problems);
      if (!entry) continue;
      if (`${entry.data.version}.md` !== name) problems.push(`${label}: trường "version" không khớp tên file`);
      for (const item of entry.data.media) {
        if (item.type !== 'youtube') checkFile(publicDir, item.src, item.type, label, problems);
      }
      for (const src of localImages(entry.body)) checkFile(publicDir, src, 'image', label, problems);
      updates.push({ ...entry.data, slug, body: entry.body });
    }
  }

  const donation = loadDonation(contentDir, publicDir, problems);

  if (problems.length) throw new ContentError(problems);
  return { products, updates, donation };
}

export const visibleProducts = (content: Content) => content.products.filter((p) => p.status === 'active');
