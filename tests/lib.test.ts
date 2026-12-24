import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { smoke } from '../scripts/smoke.ts';
import { loadDonation } from '../src/lib/donate.ts';
import { formatCount, formatDate, formatSize } from '../src/lib/format.ts';
import { runCommand } from '../src/lib/run.ts';
import { loadStats, statsFile } from '../src/lib/stats.ts';

const dir = mkdtempSync(join(tmpdir(), 'lib-'));
afterAll(() => rmSync(dir, { recursive: true, force: true }));

describe('định dạng hiển thị', () => {
  it('dung lượng, ngày và số theo kiểu Việt', () => {
    expect(formatSize(105_472_720)).toBe('100,6 MB');
    expect(formatDate('2026-10-14T04:52:03Z')).toBe('14/10/2026');
    expect(formatCount(1200)).toBe('1.200');
  });
});

describe('file số liệu', () => {
  it('chưa thu thập thì trả null, có rồi thì đọc được', () => {
    const path = statsFile({ SHOWCASE_DATA_DIR: dir });

    expect(loadStats(path)).toBeNull();
    writeFileSync(path, '{"products":[]}');
    expect(loadStats(path)).toEqual({ products: [] });
    expect(statsFile({})).toBe(join('data', 'stats.json'));
  });
});

describe('cấu hình quyên góp sai', () => {
  it.each([
    ['{', 'JSON sai cú pháp'],
    ['{"recipient": null, "qrSha256": "abc"}', 'trường "qrSha256"'],
  ])('%s', (config, message) => {
    writeFileSync(join(dir, 'donate.json'), config);
    const problems: string[] = [];

    expect(loadDonation(dir, dir, problems)).toBeNull();
    expect(problems.join()).toContain(message);
  });
});

describe('chạy lệnh ngoài', () => {
  it('trả stdout khi thành công, mã lỗi và stderr khi thất bại, 127 khi không có lệnh', async () => {
    const node = (code: string) => runCommand(process.execPath, ['-e', code]);

    expect(await node('process.stdout.write("ok"); process.stderr.write("bo qua")')).toEqual({ code: 0, output: 'ok' });
    expect(await node('process.stderr.write("hong"); process.exit(3)')).toEqual({ code: 3, output: 'hong' });
    expect((await runCommand('lenh-khong-ton-tai', [])).code).toBe(127);
    expect((await node('process.kill(process.pid, "SIGKILL")')).code).not.toBe(127);
  });
});

describe('dòng lệnh và lỗi mạng', () => {
  it('đăng bài thiếu tham số thì thoát mã 1', () => {
    const run = () => execFileSync(process.execPath, ['scripts/publish-update.ts'], { stdio: 'pipe' });

    expect(run).toThrow('--slug');
  });

  it('smoke gom lỗi mạng thay vì dừng giữa chừng', async () => {
    const problems = await smoke('https://site.test/', {
      fetch: async () => {
        throw new Error('mất mạng');
      },
    });

    expect(problems).toHaveLength(3);
    expect(problems[0]).toContain('mất mạng');
  });
});
