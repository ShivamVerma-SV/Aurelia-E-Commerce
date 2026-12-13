import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  use: {
    ...devices['Desktop Chrome'],
    viewport: { width: 1440, height: 1000 },
    baseURL: process.env['AURELIA_BASE_URL'] ?? 'http://127.0.0.1:4200',
    channel: process.env['AURELIA_CHROMIUM_CHANNEL'],
    trace: 'retain-on-failure',
  },
});
