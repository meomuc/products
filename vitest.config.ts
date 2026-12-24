import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    // Mỗi test build một site thật, dùng chung cache của Astro nên chạy tuần tự.
    fileParallelism: false,
    testTimeout: 180_000,
    hookTimeout: 180_000,
    coverage: {
      include: ['src/lib/**/*.ts', 'scripts/**/*.ts'],
      thresholds: {
        lines: 80,
        functions: 80,
        statements: 80,
        branches: 80,
        // Logic số liệu (spec 8.3). `import.meta.main` chạy ở tiến trình con nên chỉ tính dòng.
        'src/lib/releases.ts': { lines: 85, branches: 85, functions: 85 },
        'src/lib/ranking.ts': { lines: 85, branches: 85, functions: 85 },
        // Đóng gói (spec 8.3). Phần gọi từ dòng lệnh chạy ở tiến trình con nên không được tính.
        'scripts/package-release.ts': { lines: 85 },
      },
    },
  },
});
