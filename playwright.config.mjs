import { defineConfig, devices } from '@playwright/test';

// Writing candidate goldens compares/writes every screen: workers inherit this env (S-9).
if (process.argv.includes('--update-snapshots') || process.argv.includes('-u')) process.env.VISUAL_ALL = '1';

const PORT = process.env.PW_PORT || '5198';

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
  // 60 s per test: the onboarding walk (12 steps with real taps and animation waits) takes about 30 s
  // when 4 workers share the machine, so 60 s leaves a 2x margin without hiding a real hang.
  timeout: 60000,
  retries: 0,
  fullyParallel: false,
  // CI runners are small: 2 workers avoid load-induced flakiness. Locally Playwright picks its default.
  workers: process.env.CI ? 2 : undefined,
  reporter: [['list'], ['html', { outputFolder: 'playwright-report', open: 'never' }]],
  webServer: {
    command: `node tools/serve.mjs ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
  // Visual goldens never write themselves: only --update-snapshots writes (S-9).
  updateSnapshots: 'none',
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.002 } },
  use: { baseURL: `http://localhost:${PORT}` },
  projects: [
    { name: 'chromium', use: { ...shared, browserName: 'chromium' } },
    { name: 'pwa', testDir: 'tests/pwa', use: { ...shared, browserName: 'chromium' } },
    {
      name: 'visual',
      testDir: 'tests/visual',
      snapshotPathTemplate: '{testDir}/__screenshots__/{arg}{ext}',
      // Default look, with Playwright freezing CSS animations (`animations: 'disabled'` in the spec).
      // No prefers-reduced-motion: that would hide the default motion styles.
      use: { ...shared, deviceScaleFactor: 1, browserName: 'chromium' },
    },
    { name: 'webkit', use: { ...shared, browserName: 'webkit', userAgent: devices['iPhone 14'].userAgent } },
  ],
});
