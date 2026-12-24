export interface FakeRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string;
  body: string;
  assets: { name: string; size: number; download_count: number; digest: string | null; browser_download_url: string }[];
}

/** Release giả theo đúng hình dạng GitHub API. `assets` là cặp [tên file, lượt tải]. */
export function release(
  tag: string,
  assets: [string, number][] = [[`Sample-Setup-${tag.slice(1)}.exe`, 1]],
  extra: Partial<FakeRelease> = {},
  repo = 'meomuc/sample',
): FakeRelease {
  return {
    tag_name: tag,
    draft: false,
    prerelease: false,
    published_at: '2026-10-14T04:52:03Z',
    body: '',
    assets: assets.map(([name, download_count]) => ({
      name,
      size: 105_472_720,
      download_count,
      digest: `sha256:${'ab'.repeat(32)}`,
      browser_download_url: `https://github.com/${repo}/releases/download/${tag}/${name}`,
    })),
    ...extra,
  };
}
