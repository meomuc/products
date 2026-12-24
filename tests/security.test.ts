import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { parse } from 'yaml';
import { findSecrets } from '../src/lib/secrets.ts';
import { ROOT, buildSite, type Site } from './helpers/site.ts';

interface Job {
  permissions?: Record<string, string>;
  steps: { uses?: string; run?: string }[];
}
interface Workflow {
  on: Record<string, unknown>;
  permissions?: Record<string, string>;
  jobs: Record<string, Job>;
}

const workflowDir = join(ROOT, '.github', 'workflows');
const workflows = () =>
  readdirSync(workflowDir).map((name) => ({
    name,
    source: readFileSync(join(workflowDir, name), 'utf8'),
  }));

describe('workflow (S02)', () => {
  it('không dùng pull_request_target', () => {
    for (const { name, source } of workflows()) {
      expect(Object.keys((parse(source) as Workflow).on), name).not.toContain('pull_request_target');
    }
  });

  it('ghim mọi action theo commit SHA', () => {
    for (const { name, source } of workflows()) {
      const steps = Object.values((parse(source) as Workflow).jobs).flatMap((job) => job.steps);
      for (const { uses } of steps) if (uses) expect(uses, name).toMatch(/@[0-9a-f]{40}$/);
    }
  });

  it('không đưa secret vào lượt build của pull request', () => {
    for (const { name, source } of workflows()) {
      for (const line of source.split('\n').filter((l) => l.includes('secrets.'))) {
        expect(line, name).toContain("github.event_name != 'pull_request' &&");
      }
    }
  });

  it('chỉ cấp quyền ghi cho job deploy', () => {
    for (const { name, source } of workflows()) {
      const workflow = parse(source) as Workflow;
      expect(workflow.permissions, name).toEqual({ contents: 'read' });
      for (const [id, job] of Object.entries(workflow.jobs)) {
        if (id === 'deploy') expect(job.permissions).toEqual({ pages: 'write', 'id-token': 'write' });
        else expect(job.permissions, `${name}:${id}`).toBeUndefined();
      }
    }
  });
});

describe('quét secrets', () => {
  it.each([
    ['token GitHub', `ghp_${'a1B2'.repeat(9)}`],
    ['token GitHub fine-grained', `github_pat_${'a1'.repeat(30)}`],
    ['khóa riêng', `-----BEGIN ${'OPENSSH'} PRIVATE KEY-----`],
    ['khóa AWS', `AKIA${'ABCD1234'.repeat(2)}`],
    ['đường dẫn máy Windows', 'C:\\Users\\someone\\project'],
    ['đường dẫn máy Linux', '/home/runner/work/products'],
  ])('phát hiện %s và không trả về giá trị', (_label, sample) => {
    const found = findSecrets(`abc ${sample} xyz`);

    expect(found).toHaveLength(1);
    expect(found.join()).not.toContain(sample);
  });

  it('không báo nhầm nội dung thường', () => {
    expect(findSecrets('Tải MewBook tại https://github.com/meomuc/mewbook, SHA-256 583dd14e')).toEqual([]);
  });
});

describe('toàn repo (T5)', () => {
  it('không file nào được git theo dõi chứa token hay khóa', () => {
    const tracked = execFileSync('git', ['ls-files', '-z'], { cwd: ROOT, encoding: 'utf8' }).split('\0').filter(Boolean);
    const dirty = tracked
      .filter((file) => !/\.(png|webp|mp4)$/.test(file))
      .flatMap((file) => findSecrets(readFileSync(join(ROOT, file), 'utf8'), { localPaths: false }).map((f) => `${file}: ${f}`));

    expect(tracked.length).toBeGreaterThan(0);
    expect(dirty).toEqual([]);
  });
});

describe('bản build (S03)', () => {
  let site: Site | undefined;
  afterAll(() => site?.cleanup());

  it('không chứa token hay đường dẫn máy cục bộ', async () => {
    const token = `ghp_${'z9'.repeat(18)}`;
    site = await buildSite({ env: { GITHUB_TOKEN: token } });

    expect(site.ok, site.log).toBe(true);
    for (const file of site.listFiles()) {
      expect(findSecrets(site.read(file)), file).toEqual([]);
      expect(site.read(file), file).not.toContain(token);
    }
  });
});
