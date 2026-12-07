// Gate 11: the explicit console gate. The shared fixture already checks every test; this spec
// loads, reloads and waits past the 5 s live render, for a returning user and for a fresh visit.
import { test, expect } from '../helpers/fixtures.mjs';
import { seedState, BASE } from '../helpers/app.mjs';

test.describe('console gate', () => {
  test('returning user (seeded): load, reload, 7 s, nothing logged', async ({ page }) => {
    await seedState(page);
    await page.goto(BASE + '/');
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
    await page.reload();
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
    await page.waitForTimeout(7000);
    await expect(page.locator('#fx [data-chip]')).toHaveCount(5);
  });

  test('fresh visit: load, reload, 7 s, nothing logged', async ({ page }) => {
    await page.goto(BASE + '/');
    await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 });
    await page.reload();
    await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 });
    await page.waitForTimeout(7000);
  });
});
