// Gate 10 (part): with prefers-reduced-motion the app still works end to end.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '../helpers/fixtures.mjs';
import { root } from '../helpers/load.mjs';
import { walkTo, typeCode } from '../helpers/app.mjs';

test.describe('reduced motion', () => {
  test('the CSS has at least one prefers-reduced-motion rule', () => {
    const hits = {};
    for (const f of readdirSync(join(root, 'css')).filter((n) => n.endsWith('.css'))) {
      hits['css/' + f] = (readFileSync(join(root, 'css', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').match(/prefers-reduced-motion/g) || []).length;
    }
    console.log('prefers-reduced-motion rules per css file:', JSON.stringify(hits));
    expect(Object.values(hits).reduce((a, b) => a + b, 0)).toBeGreaterThan(0);
  });

  test('splash completes, Welcome appears, onboarding walks to Today, console clean', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await walkTo(page, expect, 11);
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await typeCode(page, expect, '123456');
    await expect(page.locator('#fx.on')).toHaveCount(1, { timeout: 8000 });
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible();
    await expect(page.locator('#fx [data-chip]')).toHaveCount(5);
  });
});
