import { test, expect } from '../helpers/fixtures.mjs';
import { BASE, seedState, readState } from '../helpers/app.mjs';

/** Milliseconds from navigation start until the splash is removed from the layout. */
async function splashLength(page) {
  const t0 = Date.now();
  await page.goto(BASE + '/');
  await expect(page.locator('#splash.off')).toHaveCount(1, { timeout: 8000 });
  return Date.now() - t0;
}

test.describe('splash', () => {
  test('first open: full splash, letters turn black, then Welcome', async ({ page }) => {
    await page.goto(BASE + '/');
    await expect(page.locator('#splash')).not.toHaveClass(/\bfast\b/);
    await expect(page.locator('#splash')).not.toHaveClass(/\bgone\b/);
    const letters = page.locator('#splash .sp-word .lt');
    expect(await letters.count()).toBeGreaterThan(0);
    // The letters animate from the prayer colour to black.
    await expect
      .poll(() => letters.evaluateAll((els) => els.every((e) => getComputedStyle(e).fill === 'rgb(10, 10, 10)')), { timeout: 5000 })
      .toBe(true);
    await expect(page.locator('#splash')).toHaveClass(/\bgone\b/, { timeout: 5000 });
    await expect(page.locator('#s0.on')).toHaveCount(1);
    await expect(page.locator('#splash.off')).toHaveCount(1);
    expect(await readState(page)).toBeNull();
  });

  test('second open: short splash, finishes sooner, lands on Today', async ({ page }) => {
    const full = await splashLength(page); // nothing stored yet: full splash
    await page.evaluate(() => localStorage.clear());
    await seedState(page);
    await page.reload();
    const t0 = Date.now();
    await expect(page.locator('#splash')).toHaveClass(/\bfast\b/);
    await expect(page.locator('#splash.off')).toHaveCount(1, { timeout: 8000 });
    const short = Date.now() - t0;
    expect(short).toBeLessThan(full);
    await expect(page.locator('#fx.on')).toHaveCount(1);
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible();
    await expect(page.locator('#s0.on')).toHaveCount(0);
  });
});
