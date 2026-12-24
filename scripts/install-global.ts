/**
 * Chép agent và 3 skill vào `~/.claude/` để gọi được từ dự án khác. Repo này giữ bản gốc.
 *
 *   node scripts/install-global.ts            chạy thử, không ghi gì
 *   node scripts/install-global.ts --write    ghi vào ~/.claude
 *   node scripts/install-global.ts --check    thoát mã 1 nếu bản cài khác bản gốc
 *
 * Cần biến môi trường SHOWCASE_DIR trỏ tới thư mục repo website.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { dirname, join } from 'node:path';
import { parseArgs } from 'node:util';

const FILES = [
  'agents/global-content-orchestrator.md',
  'skills/github-release-packager/SKILL.md',
  'skills/impeccable-taste-designer/SKILL.md',
  'skills/auto-release-publisher/SKILL.md',
];

const HELP = 'Đặt SHOWCASE_DIR là đường dẫn tuyệt đối tới thư mục repo website (nơi có .claude/agents).';

export interface InstallOptions {
  showcaseDir: string | undefined;
  target?: string;
  write?: boolean;
}

/** `changed` là các file thiếu hoặc khác bản gốc (trước khi ghi). */
export function installGlobal({ showcaseDir, target = join(homedir(), '.claude'), write = false }: InstallOptions) {
  if (!showcaseDir) throw new Error(`Chưa có SHOWCASE_DIR. ${HELP}`);
  const source = join(showcaseDir, '.claude');
  if (FILES.some((file) => !existsSync(join(source, file)))) {
    throw new Error(`SHOWCASE_DIR="${showcaseDir}" không phải repo website. ${HELP}`);
  }

  const changed = FILES.filter((file) => {
    const installed = join(target, file);
    return !existsSync(installed) || !readFileSync(installed).equals(readFileSync(join(source, file)));
  });
  if (write) {
    for (const file of changed) {
      mkdirSync(dirname(join(target, file)), { recursive: true });
      copyFileSync(join(source, file), join(target, file));
    }
  }
  return { target, changed };
}

/* v8 ignore start -- điểm vào dòng lệnh: chạy ở tiến trình con nên coverage không thấy */
if (import.meta.main) {
  try {
    const { values } = parseArgs({
      options: { write: { type: 'boolean' }, check: { type: 'boolean' }, target: { type: 'string' } },
    });
    const write = Boolean(values.write) && !values.check;
    const { target, changed } = installGlobal({ showcaseDir: process.env.SHOWCASE_DIR, target: values.target, write });
    const list = changed.map((file) => `  - ${file}`).join('\n');

    if (changed.length === 0) {
      console.log(`Bản cài ở ${target} khớp bản gốc.`);
    } else if (values.check) {
      console.error(`Bản cài ở ${target} thiếu hoặc đã cũ:\n${list}`);
      process.exitCode = 1;
    } else {
      console.log(`${write ? 'Đã ghi' : 'Chạy thử, sẽ ghi (thêm --write để ghi)'} vào ${target}:\n${list}`);
    }
  } catch (error) {
    console.error((error as Error).message);
    process.exitCode = 1;
  }
}
/* v8 ignore stop */
