import { test, expect } from '../helpers/fixtures.mjs';
import { tap, seedState, inApp, BASE } from '../helpers/app.mjs';

const SAT = 47, SAB = 34, H = 844;
/** Bottom edge of an element once it stopped moving. */
async function settled(loc) {
  let prev = -1, b;
  for (let i = 0; i < 40; i++) {
    b = await loc.boundingBox();
    if (b && b.y + b.height === prev) break;
    prev = b ? b.y + b.height : -1;
    await loc.page().waitForTimeout(50);
  }
  return b.y + b.height;
}

async function settledTop(loc) {
  let prev = -1, b;
  for (let i = 0; i < 40; i++) {
    b = await loc.boundingBox();
    if (b && b.y === prev) break;
    prev = b ? b.y : -1;
    await loc.page().waitForTimeout(50);
  }
  return b.y;
}

const FAKE_INSET = `:root{--sat:${SAT}px!important;--sab:${SAB}px!important}`;

test('onboarding: the CTA bar and the top bar keep clear of the insets', async ({ page }) => {
  await page.goto(BASE + '/');
  await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 });
  // Baseline without the inset: the Welcome CTA (in the bottom bar) and the top bar on step 1.
  const gap0 = H - (await settled(page.locator('#go0')));
  await tap(page, page.locator('#go0'));
  await expect(page.locator('#s1.on')).toHaveCount(1);
  await expect(page.locator('#bar')).not.toHaveClass(/\bhide\b/);
  const top0 = await settledTop(page.locator('#back'));

  await page.addStyleTag({ content: FAKE_INSET });
  await expect.poll(async () => (await page.locator('#back').boundingBox()).y).toBeGreaterThanOrEqual(SAT);
  expect((await page.locator('#back').boundingBox()).y).toBeGreaterThan(top0); // lower than without the inset

  await tap(page, page.locator('#back'));
  await expect(page.locator('#s0.on')).toHaveCount(1);
  await expect.poll(async () => { const b = await page.locator('#go0').boundingBox(); return H - (b.y + b.height); }).toBeGreaterThanOrEqual(SAB);
  const gap1 = H - (await settled(page.locator('#go0')));
  expect(gap1).toBeGreaterThan(gap0); // further from the bottom edge than without the inset
});

test('app: the nav bar keeps clear of the bottom inset on Today and More', async ({ page }) => {
  await seedState(page);
  await page.goto(BASE + '/');
  await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  const links = inApp(page, '.navw nav a');
  const gap0 = H - (await settled(inApp(page, '.navw nav'))); // baseline: no inset
  await page.addStyleTag({ content: FAKE_INSET });
  for (const i of [0, 4]) {
    if (i) { await tap(page, links.nth(i)); await expect(inApp(page, '.scr[data-id="more"]')).toBeVisible(); }
    await expect.poll(async () => { const b = await inApp(page, '.navw nav').boundingBox(); return H - (b.y + b.height); }).toBeGreaterThan(gap0);
    await expect.poll(async () => { const b = await links.nth(i).boundingBox(); return b.y + b.height; }).toBeLessThanOrEqual(H - SAB);
    const nav = await inApp(page, '.navw nav').boundingBox();
    expect(nav.y + nav.height).toBeLessThanOrEqual(H - SAB + 0.5);
    expect(nav.y + nav.height).toBeGreaterThan(H / 2);
  }
});
