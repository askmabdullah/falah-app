import { test, expect } from '../helpers/fixtures.mjs';
import { tap, walkTo, closeDobSheet, typeCode, expectStep, readState, SCENES } from '../helpers/app.mjs';

const progressSum = (page) =>
  page.locator('#prog i').evaluateAll((els) => els.reduce((a, e) => a + Number(e.style.getPropertyValue('--f') || 0), 0));

test.describe('onboarding', () => {
  test('all 12 steps to Today, dots advance, back works, only Hanafi is selectable', async ({ page }) => {
    await walkTo(page, expect, 0);
    await expect(page.locator('#bar')).toHaveClass(/\bhide\b/);

    // Step 1: name. The dots start at the first step.
    await tap(page, page.locator('#go0'));
    await expectStep(page, expect, 1);
    await expect(page.locator('#bar')).not.toHaveClass(/\bhide\b/);
    await expect(page.locator('#prog i.cur')).toHaveCount(1);
    let prev = await progressSum(page);
    await expect(page.locator('#go1')).toBeDisabled(); // needs a name first
    await page.locator('#name').fill('Test');
    await expect(page.locator('#go1')).toBeEnabled();
    await tap(page, page.locator('#go1'));

    // Step 2: gender. Back goes to step 1, forward again.
    await expectStep(page, expect, 2);
    await expect.poll(() => progressSum(page)).toBeGreaterThan(prev);
    prev = await progressSum(page);
    await tap(page, page.locator('#back'));
    await expectStep(page, expect, 1);
    await expect.poll(() => progressSum(page)).toBeLessThan(prev);
    await tap(page, page.locator('#go1'));
    await expectStep(page, expect, 2);
    await tap(page, page.locator('.gcard[data-g="m"]'));
    await expect(page.locator('.gcard[data-g="m"]')).toHaveAttribute('aria-pressed', 'true');

    // Step 3: date of birth, wheel sheet opens by itself.
    await expectStep(page, expect, 3);
    await expect(page.locator('#bsheet.open')).toHaveCount(1);
    await closeDobSheet(page, expect);
    await tap(page, page.locator('#go3'));

    // Step 4 country, step 5 city.
    await expectStep(page, expect, 4);
    await tap(page, page.locator('#go4'));
    await expectStep(page, expect, 5);
    await expect(page.locator('#cities .cty[aria-pressed="true"]')).toHaveCount(1);
    await tap(page, page.locator('#goCity'));

    // Step 6: school. Hanafi only; the other four are marked disabled.
    await expectStep(page, expect, 6);
    await expect(page.locator('.fc')).toHaveCount(5);
    await expect(page.locator('.fc:not(.soon)')).toHaveCount(1);
    await expect(page.locator('.fc:not(.soon)')).toHaveAttribute('data-f', 'hanafi');
    await expect(page.locator('.fc.soon')).toHaveCount(4);
    for (const el of await page.locator('.fc.soon').all()) await expect(el).toHaveAttribute('aria-disabled', 'true');
    await expect(page.locator('.fc.sel')).toHaveCount(1);
    await expect(page.locator('.fc.sel')).toHaveAttribute('data-f', 'hanafi');
    // Back from step 6 to step 5 and forward again.
    await tap(page, page.locator('#back'));
    await expectStep(page, expect, 5);
    await tap(page, page.locator('#goCity'));
    await expectStep(page, expect, 6);
    await tap(page, page.locator('#go5'));

    // Step 7 salah, step 8 reminders, step 9 ready.
    await expectStep(page, expect, 7);
    await tap(page, page.locator('.hcard[data-h="some"]'));
    await expectStep(page, expect, 8);
    await expect(page.locator('.trw')).toHaveCount(2);
    await tap(page, page.locator('#goRem'));
    await expectStep(page, expect, 9);
    await expect(page.locator('#chips .chip')).toHaveCount(5);
    await tap(page, page.locator('#go6'));

    // Step 10: sign up with an email. Step 11: the code.
    await expectStep(page, expect, 10);
    await expect(page.locator('#goAcc')).toBeDisabled();
    await page.locator('#aemail').fill('test@example.com');
    await expect(page.locator('#goAcc')).toBeEnabled();
    await tap(page, page.locator('#goAcc'));
    await expectStep(page, expect, 11);
    await typeCode(page, expect, '123456');
    await expect(page.locator('#otp.ok')).toHaveCount(1);

    // The app mounts on #fx and Today is visible.
    await expect(page.locator('#fx.on')).toHaveCount(1, { timeout: 8000 });
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible();
    await expect(page.locator('#fx [data-chip]')).toHaveCount(5);

    const state = await readState(page);
    expect(state).not.toBeNull();
    expect(state.ob).toBe(true);
    expect(state.name).toBe('Test');
    expect(state.gender).toBe('m');
    expect(state.fiqh).toBe('hanafi');
    for (const k of ['sample', 'sdays', 'sim']) expect(state, k).not.toHaveProperty(k);
    expect(SCENES).toHaveLength(12);
  });

  test('the length rule: a 5-digit code is not accepted (localhost refuses only non-6-digit codes)', async ({ page }) => {
    await walkTo(page, expect, 11);
    await typeCode(page, expect, '12345');
    await expect(page.locator('#otp.ok')).toHaveCount(0);
    await expect(page.locator('#sCode.on')).toHaveCount(1);
    await expect(page.locator('#fx.on')).toHaveCount(0);
  });
});
