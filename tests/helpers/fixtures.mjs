// Playwright fixtures for the end-to-end specs (S-8b).
// Every spec imports `test` and `expect` from here, never from @playwright/test, so that:
//  - the clock is frozen before the page loads, and
//  - the console check runs after every test and cannot be forgotten.
import { test as base, expect } from '@playwright/test';
import { collectConsole, freezeClock, NOON } from './app.mjs';

export const test = base.extend({
  // Override with test.use({ clockAt: '...' }) in a spec.
  clockAt: [NOON, { option: true }],
  page: async ({ page, clockAt }, use) => {
    await freezeClock(page, clockAt);
    const seen = collectConsole(page);
    await use(page);
    expect(seen.problems, 'console errors, warnings, page errors, failed requests and 4xx').toEqual([]);
  },
});

export { expect };
