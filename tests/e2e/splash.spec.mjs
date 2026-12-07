import { test, expect } from '../helpers/fixtures.mjs';
import { BASE, seedState, readState } from '../helpers/app.mjs';

/** Milliseconds from just before the navigation (goto or reload) until the splash is removed from the layout. */
async function splashLength(page, navigate) {
  const t0 = Date.now();
  await navigate();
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
    const full = await splashLength(page, () => page.goto(BASE + '/')); // nothing stored yet: full splash
    await page.evaluate(() => localStorage.clear());
    await seedState(page);
    // Same starting point as the full one: the moment the navigation is requested.
    // The `fast` class is dropped when the splash ends, so record that it appeared.
    await page.addInitScript(() => {
      const watch = () => {
        const el = document.getElementById('splash');
        if (!el) return false;
        if (el.classList.contains('fast')) window.__sawFast = true;
        new MutationObserver(() => { if (el.classList.contains('fast')) window.__sawFast = true; }).observe(el, { attributes: true, attributeFilter: ['class'] });
        return true;
      };
      if (!watch()) new MutationObserver((_, o) => { if (watch()) o.disconnect(); }).observe(document, { childList: true, subtree: true });
    });
    const short = await splashLength(page, () => page.reload());
    expect(await page.evaluate(() => window.__sawFast === true || document.getElementById('splash').classList.contains('fast'))).toBe(true);
    expect(short).toBeLessThan(full);
    await expect(page.locator('#fx.on')).toHaveCount(1);
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible();
    await expect(page.locator('#s0.on')).toHaveCount(0);
  });
});
