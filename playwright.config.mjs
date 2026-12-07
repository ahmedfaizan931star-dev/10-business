import { defineConfig } from '@playwright/test';
import { browserOptions } from './scripts/browser.mjs';

export default defineConfig({
  testDir: './tests/browser',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  workers: process.env.CI ? 2 : 4,
  timeout: 30000,
  reporter: [['list'], ['html', { open: 'never' }], ['json', { outputFile: 'reports/browser.json' }]],
  use: { baseURL: 'http://127.0.0.1:4173/10-business/', browserName: 'chromium', launchOptions: await browserOptions(), trace: 'retain-on-failure', screenshot: 'only-on-failure', viewport: { width: 1440, height: 1000 } },
  webServer: { command: 'node scripts/serve.mjs', url: 'http://127.0.0.1:4173/10-business/', reuseExistingServer: !process.env.CI, timeout: 15000 }
});
