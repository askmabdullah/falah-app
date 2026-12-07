import { test, expect } from '../helpers/fixtures.mjs';
import { tap, seedState, inApp, BASE, FULL_DAY } from '../helpers/app.mjs';

// The streak number is the leading digits of the big heading on the Streak tab. We read the digits only, never the copy.
async function streakNumber(page) {
  await tap(page, inApp(page, '.navw nav a[href="#streak"]'));
  const h = inApp(page, '.scr[data-id="streak"] section[aria-label="Current prayer"] h2 > span').first();
  await expect(h).toBeVisible();
  const m = (await h.textContent()).match(/^\s*(\d+)/);
  expect(m, 'the streak heading starts with a number').not.toBeNull();
  return Number(m[1]);
}

test('three full days then an unfinished today: the streak is 3', async ({ page }) => {
  await seedState(page, { days: { '2026-03-14': FULL_DAY, '2026-03-13': FULL_DAY, '2026-03-12': FULL_DAY } });
  await page.goto(BASE + '/');
  await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  expect(await streakNumber(page)).toBe(3);
});

test('a gap breaks the streak: only the days after the gap count', async ({ page }) => {
  await seedState(page, { days: { '2026-03-14': FULL_DAY, '2026-03-12': FULL_DAY, '2026-03-11': FULL_DAY } });
  await page.goto(BASE + '/');
  await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  expect(await streakNumber(page)).toBe(1);
});

test('a sister with a paused day keeps the streak across the pause', async ({ page }) => {
  // 12th and 13th full, 14th paused, today unfinished. Without the pause the streak would be 0.
  await seedState(page, {
    gender: 'f',
    days: { '2026-03-13': FULL_DAY, '2026-03-12': FULL_DAY },
    pauses: [{ a: '2026-03-14', b: '2026-03-14', kind: 'haidh' }],
  });
  await page.goto(BASE + '/');
  await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  expect(await streakNumber(page)).toBe(2);
});

test('the same days without the pause range give a streak of 0 (control)', async ({ page }) => {
  await seedState(page, { gender: 'f', days: { '2026-03-13': FULL_DAY, '2026-03-12': FULL_DAY } });
  await page.goto(BASE + '/');
  await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  expect(await streakNumber(page)).toBe(0);
});
