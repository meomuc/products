import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { unzipSync } from 'fflate';
import { afterEach, describe, expect, it } from 'vitest';
import { packageRelease, report, type Run } from '../scripts/package-release.ts';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));

const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'pack-'));
  dirs.push(dir);
  return dir;
};

const manifest = (artifacts: unknown[]) =>
  JSON.stringify({
    slug: 'sample-app',
    releaseRepo: 'meomuc/sample',
    version: { file: 'package.json', pattern: '"version":\\s*"([^"]+)"' },
    artifacts,
  });

const zip = (include: string[]) => ({ type: 'zip', name: 'Sample-{version}.zip', include });
const installer = { type: 'file', path: 'build/Sample-Setup-{version}.exe' };

function project(files: Record<string, string>, artifacts: unknown[] = [installer]) {
  const root = temp();
  const all = {
    'showcase.release.json': manifest(artifacts),
    'package.json': '{ "version": "1.2.0" }',
    'build/Sample-Setup-1.2.0.exe': 'MZ fake installer',
    ...files,
  };
  for (const [path, data] of Object.entries(all)) {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), data);
  }
  return root;
}

/** `gh` giả: mặc định tag và release chưa tồn tại. */
function fakeGh(existing: 'none' | 'tag' | 'release' | 'error' = 'none') {
  const calls: string[] = [];
  const run: Run = async (command, args) => {
    calls.push([command, ...args].join(' '));
    if (command !== 'gh') return { code: 127, output: 'not found' };
    if (existing === 'error') return { code: 1, output: 'HTTP 502' };
    const found = (args[0] === 'api' && existing === 'tag') || (args[0] === 'release' && existing === 'release');
    return found ? { code: 0, output: '{}' } : { code: 1, output: args[0] === 'api' ? 'HTTP 404' : 'release not found' };
  };
  return { run, calls };
}

const pack = (projectDir: string, options: Partial<Parameters<typeof packageRelease>[0]> = {}) =>
  packageRelease({ projectDir, outDir: temp(), run: fakeGh().run, ...options });

describe('đóng gói', () => {
  it('chỉ đọc GitHub, in lệnh phát hành chứ không chạy (C01)', async () => {
    const gh = fakeGh();

    const result = await pack(project({}), { run: gh.run });

    expect(gh.calls.filter((c) => c.startsWith('gh'))).toEqual([
      'gh api repos/meomuc/sample/git/ref/tags/v1.2.0',
      'gh release view v1.2.0 --repo meomuc/sample',
    ]);
    expect(result).toMatchObject({ tag: 'v1.2.0', repo: 'meomuc/sample', version: '1.2.0' });
    expect(result.artifacts).toMatchObject([
      {
        name: 'Sample-Setup-1.2.0.exe',
        size: 17,
        sha256: createHash('sha256').update('MZ fake installer').digest('hex'),
      },
    ]);
    expect(result.command).toContain('gh release create v1.2.0 ');
    expect(result.command).toContain('--repo meomuc/sample');
    expect(result.command).not.toContain('--clobber');
  });

  it('nén đúng các file đã khai báo, file khác không vào gói (C02)', async () => {
    const root = project({ 'dist/app.js': 'x', 'dist/sub/a.txt': 'a', 'README.md': 'r', 'private/notes.txt': 'n' }, [
      zip(['README.md', 'dist']),
    ]);

    const result = await pack(root);
    const entries = Object.keys(unzipSync(readFileSync(result.artifacts[0]!.path)));

    expect(entries.sort()).toEqual(['README.md', 'dist/app.js', 'dist/sub/a.txt']);
    expect(result.artifacts[0]!.contents?.sort()).toEqual(entries);
  });

  const secret = `ghp_${'a1'.repeat(18)}`;
  it.each([
    ['file .env', { 'dist/.env.local': 'A=1' }],
    ['khóa riêng', { 'dist/server.pem': 'x' }],
    ['file credential', { 'dist/credentials.json': '{}' }],
    ['token trong nội dung', { 'dist/config.js': `const t = '${secret}'` }],
  ])('dừng khi gói chứa %s và không in giá trị secret (C03)', async (_label, files) => {
    const error = await pack(project(files, [zip(['dist'])])).catch((e: Error) => e);

    expect(error).toBeInstanceOf(Error);
    expect((error as Error).message).toContain('dist/');
    expect((error as Error).message).not.toContain(secret);
  });

  it('dừng khi đường dẫn đi ra ngoài dự án bằng ".." (C04)', async () => {
    const outside = temp();
    writeFileSync(join(outside, 'x.txt'), 'x');

    await expect(pack(project({}, [zip(['../x.txt'])]))).rejects.toThrow('ngoài dự án');
  });

  it('dừng khi symlink dẫn ra ngoài dự án (C04)', async () => {
    const outside = temp();
    writeFileSync(join(outside, 'x.txt'), 'x');
    const root = project({ 'dist/a.txt': 'a' }, [zip(['dist'])]);
    symlinkSync(outside, join(root, 'dist', 'link'), 'junction');

    await expect(pack(root)).rejects.toThrow('ngoài dự án');
  });

  it.each(['tag', 'release'] as const)('dừng khi %s đã tồn tại (C05)', async (existing) => {
    await expect(pack(project({}), { run: fakeGh(existing).run })).rejects.toThrow('đã tồn tại');
  });

  it('không kiểm tra được GitHub thì dừng', async () => {
    await expect(pack(project({}), { run: fakeGh('error').run })).rejects.toThrow('Không kiểm tra được');
  });

  it('dừng khi phiên bản yêu cầu lệch với dự án (C05)', async () => {
    await expect(pack(project({}), { version: '2.0.0' })).rejects.toThrow('1.2.0');
  });

  it('dừng khi phiên bản trong tên file lệch tag (C05)', async () => {
    const root = project({ 'build/Sample-1.1.0.exe': 'x' }, [{ type: 'file', path: 'build/Sample-1.1.0.exe' }]);

    await expect(pack(root)).rejects.toThrow('tên file');
  });

  it.each([
    ['thiếu manifest', 'showcase.release.json', 'không tìm thấy'],
    ['thiếu artifact', 'build/Sample-Setup-1.2.0.exe', 'không tìm thấy'],
  ])('%s thì báo rõ', async (_label, path, message) => {
    const root = project({});
    rmSync(join(root, path));

    await expect(pack(root)).rejects.toThrow(message);
  });

  it('lệnh in ra không để shell diễn giải ký tự trong tên file', async () => {
    const root = project({ 'a$(id)`b`.md': 'ghi chú' });

    const result = await pack(root, { notesFile: 'a$(id)`b`.md' });

    expect(result.command).toMatch(/--notes-file '[^']*a\$\(id\)`b`\.md'/);
  });

  it('dừng khi đường dẫn có dấu nháy đơn vì không trích dẫn an toàn được', async () => {
    const root = project({ "it's.md": 'x' });

    await expect(pack(root, { notesFile: "it's.md" })).rejects.toThrow('nháy đơn');
  });

  it('từ chối repo của người khác', async () => {
    const root = project({});
    writeFileSync(join(root, 'showcase.release.json'), manifest([installer]).replace('meomuc/', 'nguoi-la/'));

    await expect(pack(root)).rejects.toThrow('releaseRepo');
  });
});

describe('dòng lệnh', () => {
  it('bản tóm tắt nêu repo, tag, file, mã băm và nói rõ chưa phát hành gì', async () => {
    const result = await pack(project({ 'dist/a.txt': 'a' }, [zip(['dist'])]));

    const text = report(result);

    for (const part of ['meomuc/sample', 'v1.2.0', 'Sample-1.2.0.zip', result.artifacts[0]!.sha256, '- dist/a.txt']) {
      expect(text).toContain(part);
    }
    expect(text).toContain('Chưa phát hành gì');
  });

  it('dự án không có manifest thì thoát mã 1 và báo tên file', () => {
    const run = () =>
      execFileSync(process.execPath, ['scripts/package-release.ts', '--project', temp()], { stdio: 'pipe' });

    expect(run).toThrow(/showcase\.release\.json/);
  });
});
