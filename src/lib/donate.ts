/**
 * Mã QR quyên góp. Ảnh `public/donate/qr.png` và mã băm trong `donate.json` chỉ chủ repo được đổi:
 * ảnh đổi mà mã băm không đổi thì build đỏ.
 */
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { z } from 'astro/zod';

export const QR_PATH = '/donate/qr.png';

export interface Donation {
  recipient: string;
}

const schema = z.strictObject({
  recipient: z.string().trim().min(1).nullable(),
  qrSha256: z.string().regex(/^[0-9a-f]{64}$/, 'phải là SHA-256 viết thường').nullable(),
});

export function loadDonation(contentDir: string, publicDir: string, problems: string[]): Donation | null {
  const configPath = join(contentDir, 'donate.json');
  const qrPath = join(publicDir, QR_PATH);
  const qr = existsSync(qrPath) ? readFileSync(qrPath) : null;

  let raw: unknown = { recipient: null, qrSha256: null };
  if (existsSync(configPath)) {
    try {
      raw = JSON.parse(readFileSync(configPath, 'utf8'));
    } catch {
      problems.push('donate.json: JSON sai cú pháp');
      return null;
    }
  }
  const config = schema.safeParse(raw);
  if (!config.success) {
    for (const issue of config.error.issues) {
      problems.push(`donate.json: trường "${issue.path.join('.')}": ${issue.message}`);
    }
    return null;
  }

  const { recipient, qrSha256 } = config.data;
  if (!qr) {
    if (qrSha256) problems.push(`donate.json: đã ghim mã băm nhưng thiếu public${QR_PATH}`);
    return null;
  }
  if (createHash('sha256').update(qr).digest('hex') !== qrSha256) {
    problems.push(`public${QR_PATH}: không khớp mã băm ghim trong donate.json`);
    return null;
  }
  if (!recipient) {
    problems.push('donate.json: trường "recipient": cần tên người nhận khi đã có mã QR');
    return null;
  }
  return { recipient };
}
