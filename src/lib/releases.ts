import { z } from 'astro/zod';
import { VERSION_PATTERN } from './schema.ts';

const releaseSchema = z.object({
  tag_name: z.string(),
  draft: z.boolean(),
  prerelease: z.boolean(),
  published_at: z.string().nullable(),
  body: z.string().nullish(),
  assets: z.array(
    z.object({
      name: z.string(),
      size: z.number().int().nonnegative(),
      download_count: z.number().int().nonnegative(),
      browser_download_url: z.url(),
      digest: z.string().nullish(),
    }),
  ),
});

export type Release = z.infer<typeof releaseSchema>;

export interface ReleaseRule {
  releaseRepo: string;
  tagPrefix: string;
  assetPattern: string;
}

export interface LatestRelease {
  version: string;
  date: string;
  name: string;
  url: string;
  size: number;
  sha256: string | null;
}

export interface ReleaseSummary {
  downloads: number;
  latest: LatestRelease | null;
}

export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const PAGE_SIZE = 100;
const MAX_PAGES = 50;

export async function fetchReleases(
  repo: string,
  { fetch = globalThis.fetch as Fetch, apiUrl = 'https://api.github.com', token = '' } = {},
): Promise<Release[]> {
  const headers: Record<string, string> = { accept: 'application/vnd.github+json', 'user-agent': 'products-build' };
  if (token) headers.authorization = `Bearer ${token}`;

  const releases: Release[] = [];
  for (let page = 1; page <= MAX_PAGES; page++) {
    const response = await fetch(`${apiUrl}/repos/${repo}/releases?per_page=${PAGE_SIZE}&page=${page}`, {
      headers,
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`Không đọc được release của ${repo}: HTTP ${response.status}`);
    const parsed = z.array(releaseSchema).safeParse(await response.json());
    if (!parsed.success) throw new Error(`Dữ liệu release của ${repo} không đúng định dạng`);
    releases.push(...parsed.data);
    if (parsed.data.length < PAGE_SIZE) return releases;
  }
  throw new Error(`${repo} có quá ${MAX_PAGES * PAGE_SIZE} release`);
}

function assetMatcher(pattern: string): RegExp {
  const escaped = pattern.split('*').map((part) => part.replace(/[.+?^${}()|[\]\\]/g, '\\$&'));
  return new RegExp(`^${escaped.join('.*')}$`);
}

/** Phiên bản ổn định của tag, hoặc `null` nếu tag không theo quy ước hay là bản thử. */
function stableVersion(tag: string, prefix: string): string | null {
  const version = tag.startsWith(prefix) ? tag.slice(prefix.length) : '';
  return VERSION_PATTERN.test(version) && !version.includes('-') ? version : null;
}

export function compareVersions(a: string, b: string): number {
  const left = a.split('.').map(Number);
  const right = b.split('.').map(Number);
  return (left[0]! - right[0]!) || (left[1]! - right[1]!) || (left[2]! - right[2]!);
}

export function summarizeReleases(releases: Release[], rule: ReleaseRule): ReleaseSummary {
  const matches = assetMatcher(rule.assetPattern);
  const published = releases.filter((release) => !release.draft);
  const downloads = published
    .flatMap((release) => release.assets)
    .filter((asset) => matches.test(asset.name))
    .reduce((sum, asset) => sum + asset.download_count, 0);

  const newest = published
    .flatMap((release) => {
      const version = stableVersion(release.tag_name, rule.tagPrefix);
      return version && !release.prerelease ? [{ release, version }] : [];
    })
    .sort((a, b) => compareVersions(b.version, a.version))[0];
  if (!newest) return { downloads, latest: null };

  const { release, version } = newest;
  const asset = release.assets.find((candidate) => matches.test(candidate.name));
  if (!asset) {
    throw new Error(
      `${rule.releaseRepo}: release ${release.tag_name} không có file khớp "${rule.assetPattern}"`,
    );
  }
  const expected = `https://github.com/${rule.releaseRepo}/releases/download/`.toLowerCase();
  if (!asset.browser_download_url.toLowerCase().startsWith(expected)) {
    throw new Error(`Link tải của ${rule.releaseRepo} trỏ ra ngoài repo: ${asset.name}`);
  }

  return {
    downloads,
    latest: {
      version,
      date: (release.published_at ?? '').slice(0, 10),
      name: asset.name,
      url: asset.browser_download_url,
      size: asset.size,
      sha256: /^sha256:([0-9a-f]{64})$/.exec(asset.digest ?? '')?.[1] ?? null,
    },
  };
}
