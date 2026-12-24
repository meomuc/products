import { z } from 'astro/zod';
import { ALLOWED_OWNERS, CATEGORIES } from '../config/site.ts';

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const VERSION_PATTERN = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

const text = z.string().trim().min(1);
const httpsUrl = z.url({ protocol: /^https$/, error: 'phải là link https' });

/** File trong `public/media/`, không cho đi ngược thư mục. */
const mediaSrc = z
  .string()
  .regex(/^\/media\/[\w./-]+$/, 'phải nằm trong /media/')
  .refine((src) => !src.includes('..'), 'không được chứa ".."');

const image = z.strictObject({ src: mediaSrc, alt: text });

const media = z.discriminatedUnion('type', [
  z.strictObject({ type: z.literal('image'), src: mediaSrc, alt: text }),
  z.strictObject({ type: z.literal('video'), src: mediaSrc, alt: text }),
  z.strictObject({
    type: z.literal('youtube'),
    id: z.string().regex(/^[\w-]{11}$/, 'phải là mã video YouTube 11 ký tự'),
    alt: text,
  }),
]);

export const releaseRepoSchema = z
  .string()
  .regex(/^[\w-]+\/[\w.-]+$/, 'phải có dạng owner/name')
  .refine(
    (repo) => (ALLOWED_OWNERS as readonly string[]).includes(repo.split('/')[0] ?? ''),
    `owner phải thuộc: ${ALLOWED_OWNERS.join(', ')}`,
  );

export const productSchema = z.strictObject({
  name: text,
  tagline: text.max(120),
  category: z.enum(Object.keys(CATEGORIES) as [keyof typeof CATEGORIES]),
  status: z.enum(['active', 'hidden']),
  platforms: z.array(z.enum(['windows', 'macos', 'linux', 'android', 'web'])).min(1),
  releaseRepo: releaseRepoSchema,
  tagPrefix: z.string().regex(/^[\w.-]*$/),
  assetPattern: z.string().regex(/^[\w .()*-]+$/, 'chỉ gồm tên file và dấu *'),
  license: text,
  unsignedInstaller: z.boolean().default(false),
  cover: image.optional(),
  screenshots: z.array(image).default([]),
  links: z
    .strictObject({
      homepage: httpsUrl.nullish(),
      source: httpsUrl.nullish(),
      docs: httpsUrl.nullish(),
    })
    .default({}),
});

export const updateSchema = z.strictObject({
  version: z.string().regex(VERSION_PATTERN, 'phải là semver'),
  date: z.iso.date(),
  title: text,
  highlights: z.array(text).min(1),
  media: z.array(media).default([]),
});

export type ProductData = z.infer<typeof productSchema>;
export type UpdateData = z.infer<typeof updateSchema>;
export type Media = UpdateData['media'][number];
