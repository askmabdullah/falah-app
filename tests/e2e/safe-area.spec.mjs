import { test, expect } from '../helpers/fixtures.mjs';
import { tap, seedState, inApp, BASE } from '../helpers/app.mjs';

const SAT = 47, SAB = 34, H = 844;
const FAKE_INSET = `:root{--sat:${SAT}px!important;--sab:${SAB}px!important}`;

test('onboarding: the CTA bar and the top bar keep clear of the insets', async ({ page }) => {
  await page.goto(BASE + '/');
  await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 });
  await page.addStyleTag({ content: FAKE_INSET });
  await tap(page, page.locator('#go0'));
  await expect(page.locator('#s1.on')).toHaveCount(1);
  await expect(page.locator('#bar')).not.toHaveClass(/\bhide\b/);
  const cta = await page.locator('#go1').boundingBox();
  expect(cta.y + cta.height).toBeLessThanOrEqual(H - SAB);
  const back = await page.locator('#back').boundingBox();
  expect(back.y).toBeGreaterThanOrEqual(SAT);
});

test('app: the nav bar keeps clear of the bottom inset on Today and More', async ({ page }) => {
  await seedState(page);
  await page.goto(BASE + '/');
  await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  await page.addStyleTag({ content: FAKE_INSET });
  const links = inApp(page, '.navw nav a');
  for (const i of [0, 4]) {
    if (i) { await tap(page, links.nth(i)); await expect(inApp(page, '.scr[data-id="more"]')).toBeVisible(); }
    await expect.poll(async () => { const b = await links.nth(i).boundingBox(); return b.y + b.height; }).toBeLessThanOrEqual(H - SAB);
    const nav = await inApp(page, '.navw nav').boundingBox();
    expect(nav.y + nav.height).toBeLessThanOrEqual(H - SAB + 0.5);
    expect(nav.y + nav.height).toBeGreaterThan(H / 2);
  }
});
