import { test, expect } from '../helpers/fixtures.mjs';
import { tap, seedState, readState, inApp, BASE, NOON } from '../helpers/app.mjs';

const today = '2026-03-15';
const daysOf = async (page) => (await readState(page)).days[today] || {};

test.describe('today', () => {
  test.beforeEach(async ({ page }) => {
    await seedState(page);
    await page.goto(BASE + '/');
    await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  });

  test('five prayer chips: one current, one missed, three upcoming', async ({ page }) => {
    await expect(inApp(page, '[data-chip]')).toHaveCount(5);
    await expect(inApp(page, '[data-chip][data-kind="now"]')).toHaveCount(1);
    await expect(inApp(page, '[data-chip="dhuhr"]')).toHaveAttribute('data-kind', 'now');
    await expect(inApp(page, '[data-chip="fajr"]')).toHaveAttribute('data-kind', 'miss');
    await expect(inApp(page, '[data-chip][data-kind="plain"]')).toHaveCount(3);
  });

  test('I prayed, alone, Save: toast with Undo; Undo removes the record', async ({ page }) => {
    expect(await daysOf(page)).toEqual({});
    await tap(page, inApp(page, 'section[aria-label="Current prayer"] button'));
    await expect(inApp(page, '.sh.on')).toHaveCount(1);

    // Sheet: Skip, two how-choices (jamaat, alone), rak'ah toggles, Save last.
    const how = inApp(page, '.sh button[aria-pressed]');
    await expect(how.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await tap(page, how.nth(1)); // alone
    await expect(how.nth(1)).toHaveAttribute('aria-pressed', 'true');
    await expect(how.nth(0)).toHaveAttribute('aria-pressed', 'false');
    await tap(page, inApp(page, '.sh button').last()); // Save

    await expect(inApp(page, '#toast.on button')).toHaveCount(1);
    await expect(inApp(page, '.sh.on')).toHaveCount(0);
    const saved = await daysOf(page);
    expect(Object.keys(saved)).toEqual(['dhuhr']);
    expect(saved.dhuhr.how).toBe('alone');
    await expect(inApp(page, '[data-chip][data-kind="now"]')).toHaveCount(0); // the current prayer is done

    await tap(page, inApp(page, '#toast.on button'));
    await expect(inApp(page, '#toast.on')).toHaveCount(0);
    expect(await daysOf(page)).toEqual({});
    await expect(inApp(page, '[data-chip="dhuhr"]')).toHaveAttribute('data-kind', 'now');
    await expect(inApp(page, '[data-chip]')).toHaveCount(5);
  });

  test('the earlier prayer chip opens the missed sheet with three choices', async ({ page }) => {
    await tap(page, inApp(page, '[data-chip="fajr"]'));
    await expect(inApp(page, '.sh.on')).toHaveCount(1);
    const choices = inApp(page, '.sh button[aria-pressed]');
    await expect(choices).toHaveCount(3);
    await expect(inApp(page, '.sh button[aria-pressed="true"]')).toHaveCount(1);
    await tap(page, choices.nth(2)); // not yet: stays in Qaza
    await expect(choices.nth(2)).toHaveAttribute('aria-pressed', 'true');
    await tap(page, inApp(page, '.sh button').last()); // Save
    await expect(inApp(page, '.sh.on')).toHaveCount(0);
    expect(await daysOf(page)).toEqual({}); // nothing recorded
  });

  test('the 5 second live re-render updates the time left after the clock moves on', async ({ page }) => {
    // The tick (setInterval 5000) rewrites the "time left" text only when it changed, so it proves the tick ran.
    const left = inApp(page, 'section[aria-label="Current prayer"] h2');
    const before = await left.textContent();
    await page.clock.setFixedTime(new Date(new Date(NOON).getTime() + 20 * 60 * 1000)); // 20 minutes later
    await expect.poll(() => left.textContent(), { timeout: 8000 }).not.toBe(before);
    await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible();
    await expect(inApp(page, '[data-chip]')).toHaveCount(5);
  });
});
