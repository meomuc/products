import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { installGlobal } from '../scripts/install-global.ts';
import { ROOT } from './helpers/site.ts';

const dirs: string[] = [];
afterEach(() => dirs.splice(0).forEach((dir) => rmSync(dir, { recursive: true, force: true })));
const temp = () => {
  const dir = mkdtempSync(join(tmpdir(), 'install-'));
  dirs.push(dir);
  return dir;
};

const AGENT = 'agents/global-content-orchestrator.md';
const SKILLS = ['github-release-packager', 'impeccable-taste-designer', 'auto-release-publisher'];
const FILES = [AGENT, ...SKILLS.map((name) => `skills/${name}/SKILL.md`)];

const frontmatter = (path: string) =>
  parse(/^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(join(ROOT, '.claude', path), 'utf8'))![1]!);

describe('frontmatter theo mục 7 của spec', () => {
  it('agent có đúng công cụ, model và 3 skill', () => {
    expect(frontmatter(AGENT)).toMatchObject({
      name: 'global-content-orchestrator',
      tools: 'Read, Grep, Glob, Edit, Write, Bash, Skill',
      model: 'inherit',
      skills: SKILLS,
    });
  });

  it.each(SKILLS)('skill %s chỉ được cấp sẵn quyền đọc', (name) => {
    expect(frontmatter(`skills/${name}/SKILL.md`)).toMatchObject({ name, 'allowed-tools': 'Read, Grep, Glob' });
  });
});

describe('cài toàn cục', () => {
  it('mặc định chỉ chạy thử, không ghi gì', () => {
    const target = temp();

    const result = installGlobal({ showcaseDir: ROOT, target });

    expect(result.changed.sort()).toEqual([...FILES].sort());
    expect(FILES.some((file) => existsSync(join(target, file)))).toBe(false);
  });

  it('ghi khi được yêu cầu, chạy lại thì không còn gì đổi', () => {
    const target = temp();

    installGlobal({ showcaseDir: ROOT, target, write: true });

    expect(FILES.every((file) => existsSync(join(target, file)))).toBe(true);
    expect(installGlobal({ showcaseDir: ROOT, target }).changed).toEqual([]);
  });

  const cli = (args: string[], showcaseDir: string | undefined) =>
    execFileSync(process.execPath, ['scripts/install-global.ts', ...args], {
      env: { ...process.env, SHOWCASE_DIR: showcaseDir ?? '' },
      stdio: 'pipe',
    }).toString();

  it('--check báo bản cài cũ và thoát mã khác 0 (C07)', () => {
    const target = temp();
    installGlobal({ showcaseDir: ROOT, target, write: true });
    expect(cli(['--check', '--target', target], ROOT)).toContain('khớp');

    writeFileSync(join(target, AGENT), 'bản cũ');

    expect(() => cli(['--check', '--target', target], ROOT)).toThrow(AGENT);
    expect(readFileSync(join(target, AGENT), 'utf8')).toBe('bản cũ');
  });

  it.each([
    ['thiếu', () => undefined],
    ['trỏ sai thư mục', temp],
  ])('SHOWCASE_DIR %s thì dừng với hướng dẫn, không ghi file (C08)', (_label, showcaseDir) => {
    const target = temp();

    expect(() => cli(['--write', '--target', target], showcaseDir())).toThrow('SHOWCASE_DIR');
    expect(existsSync(join(target, AGENT))).toBe(false);
  });
});
