import { defineConfig, devices } from '@playwright/test';

const shared = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
  locale: 'en-US',
  timezoneId: 'Asia/Karachi',
};

export default defineConfig({
  testDir: 'tests/e2e',
  timeout: 60000,
  retries: 0,
  fullyParallel: false,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  webServer: {
    command: 'node tools/serve.mjs 5198',
    url: 'http://localhost:5198',
    reuseExistingServer: false,
  },
  use: { baseURL: 'http://localhost:5198' },
  projects: [
    { name: 'chromium', use: { ...shared, browserName: 'chromium' } },
    { name: 'webkit', use: { ...shared, browserName: 'webkit', userAgent: devices['iPhone 14'].userAgent } },
  ],
});
