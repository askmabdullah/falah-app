import { test, expect } from '../helpers/fixtures.mjs';
import { tap, walkTo, expectStep, BASE } from '../helpers/app.mjs';

// How the app sets direction: #app gets dir, and the classes ur / ru; <html lang> follows the language.
const LANGS = [
  { id: 'en', index: 0, dir: 'ltr', lang: 'en', cls: null },
  { id: 'ru', index: 1, dir: 'ltr', lang: 'ur-Latn', cls: 'ru' },
  { id: 'ur', index: 2, dir: 'rtl', lang: 'ur', cls: 'ur' },
];

for (const L of LANGS) {
  test(`language ${L.id}: direction ${L.dir}, steps 1 to 3 run clean`, async ({ page }) => {
    await page.goto(BASE + '/');
    await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 });
    const btn = page.locator(`#seg button[data-l="${L.id}"]`);
    await tap(page, btn);
    await expect(btn).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#app')).toHaveAttribute('dir', L.dir);
    await expect(page.locator('html')).toHaveAttribute('lang', L.lang);
    await expect(page.locator('#app')).toHaveClass(L.cls === 'ur' ? /\bur\b/ : /^(?!.*\bur\b)/);
    if (L.cls === 'ru') await expect(page.locator('#app')).toHaveClass(/\bru\b/);

    await tap(page, page.locator('#go0'));
    await expectStep(page, expect, 1);
    await expect(page.locator('#app')).toHaveAttribute('dir', L.dir);
    await page.locator('#name').fill('Test');
    await tap(page, page.locator('#go1'));
    await expectStep(page, expect, 2);
    await tap(page, page.locator('.gcard[data-g="m"]'));
    await expectStep(page, expect, 3);
    await expect(page.locator('#bsheet.open')).toHaveCount(1);
    await expect(page.locator('#app')).toHaveAttribute('dir', L.dir);
    // Layout follows direction: the Back button sits on the leading side.
    const back = await page.locator('#back').boundingBox();
    if (L.dir === 'rtl') expect(back.x).toBeGreaterThan(195);
    else expect(back.x).toBeLessThan(195);
  });
}
