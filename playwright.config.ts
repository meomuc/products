import { defineConfig } from '@playwright/test';

const url = 'http://127.0.0.1:4399/products/';

export default defineConfig({
  testDir: 'tests/e2e',
  testMatch: '*.spec.ts',
  use: { baseURL: url, browserName: 'chromium' },
  webServer: { command: 'node tests/e2e/serve.ts', url, timeout: 180_000, reuseExistingServer: false },
});
