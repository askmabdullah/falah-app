import { test, expect } from '../helpers/fixtures.mjs';
import { tap, seedState, inApp, BASE } from '../helpers/app.mjs';

// HANDOFF section 2. Tab ids come from the nav links (href), not from copy.
const ORDERS = {
  m: { tabs: ['today', 'masjid', 'circle', 'streak', 'more'], screens: ['today', 'mempty', 'cempty', 'streak', 'more'] },
  f: { tabs: ['today', 'circle', 'cal', 'streak', 'more'], screens: ['today', 'cempty', 'mydays', 'streak', 'more'] },
};

for (const [gender, who] of [['m', 'brothers'], ['f', 'sisters']]) {
  test(`${who}: five tabs in the right order, each opens its page`, async ({ page }) => {
    const want = ORDERS[gender];
    await seedState(page, { gender });
    await page.goto(BASE + '/');
    await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });

    const links = inApp(page, '.navw nav a');
    await expect(links).toHaveCount(5);
    const hrefs = await links.evaluateAll((as) => as.map((a) => a.getAttribute('href').slice(1)));
    expect(hrefs).toEqual(want.tabs);
    for (const a of await links.all()) await expect(a).toHaveAttribute('aria-label', /.+/);

    for (let i = 0; i < 5; i++) {
      await tap(page, links.nth(i));
      await expect(links.nth(i)).toHaveClass(/\bon\b/);
      await expect(inApp(page, `.navw nav a.on`)).toHaveCount(1);
      const page_ = inApp(page, `.scr[data-id="${want.screens[i]}"]`);
      await expect(page_).toBeVisible();
    }
  });
}
