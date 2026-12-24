/**
 * Đóng gói theo `showcase.release.json` của một dự án sản phẩm.
 *
 * Script chỉ đọc GitHub và ghi vào thư mục tạm. Nó in ra lệnh `gh release create` chứ không chạy,
 * để việc phát hành luôn là một bước riêng phải được xác nhận.
 *
 *   node scripts/package-release.ts --project <thư mục> [--version 1.2.0] [--notes-file CHANGELOG.md]
 */
import { execFile } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, realpathSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { parseArgs } from 'node:util';
import { z } from 'astro/zod';
import { zipSync } from 'fflate';
import { findSecrets } from '../src/lib/secrets.ts';
import { SLUG_PATTERN, VERSION_PATTERN, releaseRepoSchema } from '../src/lib/schema.ts';

export type Run = (command: string, args: string[]) => Promise<{ code: number; output: string }>;

const FORBIDDEN_FILE =
  /^(\.env.*|\.npmrc|\.netrc|id_(rsa|dsa|ecdsa|ed25519)(\..*)?|.*\.(pem|key|pfx|p12|kdbx|keystore|jks)|(credentials|secrets?)(\..*)?)$/i;

const manifestSchema = z.strictObject({
  slug: z.string().regex(SLUG_PATTERN),
  releaseRepo: releaseRepoSchema,
  tagPrefix: z.string().regex(/^[\w.-]*$/).default('v'),
  version: z.strictObject({ file: z.string(), pattern: z.string() }),
  artifacts: z
    .array(
      z.discriminatedUnion('type', [
        z.strictObject({ type: z.literal('file'), path: z.string() }),
        z.strictObject({
          type: z.literal('zip'),
          name: z.string().regex(/^[\w.{}-]+\.zip$/),
          include: z.array(z.string()).min(1),
        }),
      ]),
    )
    .min(1),
});

export interface Artifact {
  name: string;
  path: string;
  size: number;
  sha256: string;
  contents?: string[];
}

export interface PackResult {
  repo: string;
  tag: string;
  version: string;
  artifacts: Artifact[];
  command: string;
}

export interface PackOptions {
  projectDir: string;
  version?: string;
  notesFile?: string;
  outDir?: string;
  run?: Run;
}

const runCommand: Run = (command, args) =>
  new Promise((done) => {
    execFile(command, args, { windowsHide: true }, (error, stdout, stderr) => {
      const code = error ? (typeof error.code === 'number' ? error.code : 127) : 0;
      done({ code, output: `${stdout}${stderr}` });
    });
  });

const isInside = (root: string, path: string) => {
  const rel = relative(root, path);
  return rel !== '..' && !rel.startsWith(`..${sep}`) && !isAbsolute(rel);
};

/** Đường dẫn thật của một mục trong dự án; `..` hay symlink dẫn ra ngoài đều bị chặn. */
function insideProject(root: string, path: string): string {
  const target = resolve(root, path);
  if (!isInside(root, target)) throw new Error(`Đường dẫn trỏ ra ngoài dự án: ${path}`);
  if (!existsSync(target)) throw new Error(`Đã khai báo nhưng không tìm thấy: ${path}`);
  const real = realpathSync(target);
  if (!isInside(root, real)) throw new Error(`Đường dẫn trỏ ra ngoài dự án: ${path}`);
  return real;
}

/** Danh sách file (tên tương đối, đường dẫn thật) của một mục khai báo, kể cả thư mục con. */
function expand(root: string, entry: string): [string, string][] {
  const real = insideProject(root, entry);
  const name = entry.replaceAll('\\', '/').replace(/\/+$/, '');
  if (!statSync(real).isDirectory()) return [[name, real]];
  return readdirSync(real).sort().flatMap((child) => expand(root, `${name}/${child}`));
}

function inspect(name: string, data: Uint8Array): void {
  if (FORBIDDEN_FILE.test(basename(name))) throw new Error(`Không được đóng gói file nhạy cảm: ${name}`);
  const found = findSecrets(Buffer.from(data).toString('latin1'), { localPaths: false });
  if (found.length) throw new Error(`${name} có vẻ chứa ${found.join(', ')}`);
}

async function assertNewTag(run: Run, repo: string, tag: string) {
  const checks: [string[], RegExp][] = [
    [['api', `repos/${repo}/git/ref/tags/${tag}`], /HTTP 404/],
    [['release', 'view', tag, '--repo', repo], /release not found/i],
  ];
  for (const [args, missing] of checks) {
    const { code, output } = await run('gh', args);
    if (code === 0) throw new Error(`Tag ${tag} đã tồn tại ở ${repo}. Release đã phát hành là bất biến.`);
    if (!missing.test(output)) throw new Error(`Không kiểm tra được ${repo}: ${output.trim().split('\n')[0]}`);
  }
}

const quote = (value: string) => (/^[\w./:-]+$/.test(value) ? value : `"${value.replaceAll('"', '\\"')}"`);

export async function packageRelease({
  projectDir,
  version: wanted,
  notesFile,
  outDir,
  run = runCommand,
}: PackOptions): Promise<PackResult> {
  const root = realpathSync(projectDir);
  const parsed = manifestSchema.safeParse(
    JSON.parse(readFileSync(insideProject(root, 'showcase.release.json'), 'utf8')),
  );
  if (!parsed.success) {
    const issues = parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; ');
    throw new Error(`showcase.release.json không hợp lệ: ${issues}`);
  }
  const manifest = parsed.data;

  const source = readFileSync(insideProject(root, manifest.version.file), 'utf8');
  const version = new RegExp(manifest.version.pattern).exec(source)?.[1] ?? '';
  if (!VERSION_PATTERN.test(version)) throw new Error(`Không đọc được phiên bản từ ${manifest.version.file}`);
  if (wanted && wanted !== version) {
    throw new Error(`Bạn yêu cầu ${wanted} nhưng ${manifest.version.file} ghi ${version}`);
  }
  const tag = `${manifest.tagPrefix}${version}`;
  const target = outDir ?? join(tmpdir(), 'showcase-release', `${manifest.slug}-${tag}`);
  mkdirSync(target, { recursive: true });

  const artifacts: Artifact[] = manifest.artifacts.map((spec) => {
    const expanded = (text: string) => text.replaceAll('{version}', version);
    let name: string;
    let data: Uint8Array;
    let contents: string[] | undefined;
    if (spec.type === 'file') {
      const path = expanded(spec.path);
      name = basename(path);
      data = readFileSync(insideProject(root, path));
      inspect(path, data);
    } else {
      name = expanded(spec.name);
      const entries: Record<string, Uint8Array> = {};
      for (const [entry, real] of spec.include.flatMap((item) => expand(root, expanded(item)))) {
        entries[entry] = readFileSync(real);
        inspect(entry, entries[entry]);
      }
      contents = Object.keys(entries);
      // Mốc thời gian cố định để cùng nội dung cho cùng mã băm.
      data = zipSync(entries, { mtime: new Date('2020-01-01T00:00:00Z') });
    }
    const named = /\d+\.\d+\.\d+/.exec(name)?.[0];
    if (named !== version.split('-')[0]) {
      throw new Error(`Phiên bản trong tên file "${name}" không khớp tag ${tag}`);
    }
    const path = join(target, name);
    writeFileSync(path, data);
    return { name, path, size: data.length, sha256: createHash('sha256').update(data).digest('hex'), contents };
  });

  await assertNewTag(run, manifest.releaseRepo, tag);

  const notes = notesFile ? ['--notes-file', insideProject(root, notesFile)] : ['--notes', `Phiên bản ${version}`];
  const command = [
    'gh', 'release', 'create', tag,
    ...artifacts.map((a) => a.path),
    '--repo', manifest.releaseRepo,
    '--title', tag,
    ...notes,
  ].map(quote).join(' ');

  return { repo: manifest.releaseRepo, tag, version, artifacts, command };
}

export function report({ repo, tag, artifacts, command }: PackResult): string {
  const lines = [`Repo đích: ${repo}`, `Tag: ${tag}`, ''];
  for (const artifact of artifacts) {
    lines.push(`${artifact.name}  (${artifact.size} byte)`, `  SHA-256: ${artifact.sha256}`, `  ${artifact.path}`);
    for (const entry of artifact.contents ?? []) lines.push(`    - ${entry}`);
  }
  lines.push('', 'Chưa phát hành gì. Sau khi chủ repo đồng ý, chạy:', command);
  return lines.join('\n');
}

if (import.meta.main) {
  try {
    const { values } = parseArgs({
      options: { project: { type: 'string' }, version: { type: 'string' }, 'notes-file': { type: 'string' } },
    });
    const result = await packageRelease({
      projectDir: values.project ?? process.cwd(),
      version: values.version,
      notesFile: values['notes-file'],
    });
    console.log(report(result));
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
