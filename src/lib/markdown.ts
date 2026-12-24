import { fromMarkdown } from 'mdast-util-from-markdown';
import { gfmFromMarkdown } from 'mdast-util-gfm';
import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';

interface Node {
  type: string;
  url?: string;
  alt?: string | null;
  children?: Node[];
  position?: { start: { line: number } };
}

/** Chỉ nhận `https:` hoặc đường dẫn tương đối. */
export function isSafeUrl(url: string): boolean {
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u0020\\]/.test(url) || url.startsWith('//')) return false;
  return /^https:/i.test(url) || !/^[^/?#]*:/.test(url);
}

/** Trả về danh sách lỗi: HTML thô, link nguy hiểm, ảnh thiếu `alt`. */
export function checkMarkdown(body: string): string[] {
  const problems: string[] = [];
  const visit = (node: Node) => {
    const where = `dòng ${node.position?.start.line ?? '?'}`;
    if (node.type === 'html') problems.push(`${where}: không được dùng HTML thô`);
    if (node.url !== undefined && !isSafeUrl(node.url)) {
      problems.push(`${where}: link chỉ được là https hoặc đường dẫn tương đối (${node.url})`);
    }
    if (node.type === 'image' && !node.alt?.trim()) problems.push(`${where}: ảnh thiếu alt`);
    node.children?.forEach(visit);
  };
  visit(fromMarkdown(body, { extensions: [gfm()], mdastExtensions: [gfmFromMarkdown()] }) as Node);
  return problems;
}

/** Đường dẫn ảnh cục bộ được dùng trong thân bài, để kiểm tra dung lượng. */
export function localImages(body: string): string[] {
  const found: string[] = [];
  const visit = (node: Node) => {
    if (node.type === 'image' && node.url?.startsWith('/')) found.push(node.url);
    node.children?.forEach(visit);
  };
  visit(fromMarkdown(body) as Node);
  return found;
}

/** micromark mặc định thoát HTML thô và bỏ giao thức nguy hiểm. */
export function renderMarkdown(body: string, base = '/'): string {
  const root = base.replace(/\/$/, '');
  return micromark(body, { extensions: [gfm()], htmlExtensions: [gfmHtml()] }).replace(
    /(href|src)="\/(?!\/)/g,
    `$1="${root}/`,
  );
}
