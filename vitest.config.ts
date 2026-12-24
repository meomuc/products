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
      thresholds: { lines: 80, functions: 80, statements: 80, branches: 80 },
    },
  },
});
