const PATTERNS: [string, RegExp][] = [
  ['token GitHub', /gh[pousr]_[A-Za-z0-9]{36,}|github_pat_\w{40,}/],
  ['khóa riêng', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['khóa AWS', /\bAKIA[0-9A-Z]{16}\b/],
  ['khóa API', /\b(?:sk-[A-Za-z0-9_-]{32,}|AIza[\w-]{35}|xox[abprs]-[A-Za-z0-9-]{10,})/],
  ['đường dẫn máy cục bộ', /[A-Za-z]:\\(?:Users|VIBE_APP)\\|\/(?:home|Users)\/[\w.-]+\//],
];

/** Trả về tên loại phát hiện được. Không bao giờ trả về giá trị để log không lộ secret. */
export function findSecrets(text: string): string[] {
  return PATTERNS.filter(([, pattern]) => pattern.test(text)).map(([label]) => label);
}
