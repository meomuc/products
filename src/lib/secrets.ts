const LOCAL_PATH = 'đường dẫn máy cục bộ';

const PATTERNS: [string, RegExp][] = [
  ['token GitHub', /gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{40,}/],
  ['khóa riêng', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['khóa AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['khóa API', /\b(?:sk-[A-Za-z0-9_-]{32,}|AIza[\w-]{35}|xox[abprs]-[A-Za-z0-9-]{10,})/],
  [LOCAL_PATH, /[A-Za-z]:\\(?:Users|VIBE_APP)\\|\/(?:home|Users)\/[\w.-]+\//],
];

/**
 * Trả về tên loại phát hiện được. Không bao giờ trả về giá trị để log không lộ secret.
 * File nhị phân đã build thường nhúng đường dẫn máy build, nên khi đóng gói tắt `localPaths`.
 */
export function findSecrets(text: string, { localPaths = true } = {}): string[] {
  return PATTERNS.filter(([label, pattern]) => (localPaths || label !== LOCAL_PATH) && pattern.test(text)).map(
    ([label]) => label,
  );
}
