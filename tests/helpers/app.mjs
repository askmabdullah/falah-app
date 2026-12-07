// Helpers for the browser tests (S-8b, S-8c). Real taps only, never .click().
import { setTimeout as sleep } from 'node:timers/promises';

/** Scroll the element into view, then tap the centre of its bounding box with a real touch. */
export async function tap(page, locator) {
  await locator.scrollIntoViewIfNeeded();
  // Wait until the element has stopped moving (screens animate in), then tap its centre.
  let box = await locator.boundingBox();
  for (let i = 0; i < 40; i++) {
    await sleep(50);
    const next = await locator.boundingBox();
    const still = box && next && box.x === next.x && box.y === next.y && box.width === next.width && box.height === next.height;
    box = next;
    if (still) break;
  }
  if (!box) throw new Error('tap: element has no bounding box');
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}

/** Freeze the page clock at an ISO time, e.g. '2026-03-15T09:00:00+05:00'. Call before page.goto. */
export async function freezeClock(page, iso) {
  await page.clock.setFixedTime(new Date(iso));
}

/** Record everything that should make a test fail. Read `.problems` at the end. */
export function collectConsole(page) {
  const problems = [];
  page.on('console', (m) => {
    if (m.type() === 'error' || m.type() === 'warning') problems.push(`console ${m.type()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => problems.push(`page error: ${e.message}`));
  page.on('requestfailed', (r) => problems.push(`request failed: ${r.url()} ${r.failure()?.errorText ?? ''}`.trim()));
  page.on('response', (r) => {
    if (r.status() >= 400) problems.push(`HTTP ${r.status()}: ${r.url()}`);
  });
  return { problems };
}

// ---- Added in S-8b: shared constants and flows for the end-to-end specs. Nothing above was changed. ----

export const NOON = '2026-03-15T13:00:00+05:00'; // Dhuhr is the current prayer, Fajr is missed
export const MORNING = '2026-03-15T09:00:00+05:00'; // between Fajr and Dhuhr: no prayer is current
export const BASE = `http://localhost:${process.env.PW_PORT || '5198'}`;

/** Scene ids in onboarding order, step 0 to 11. */
export const SCENES = ['s0', 's1', 's2', 's3', 's4', 'sCity', 's5', 'sHab', 'sRem', 's6', 'sAcc', 'sCode'];

/** A fake, completed profile in the real shape (taken from a real onboarding run, fake data only). */
export function fakeProfile(over = {}) {
  return {
    ob: true, name: 'Test', gender: 'm', country: 'PK', city: 0, gps: null, fiqh: 'hanafi', lang: 0,
    days: {}, joined: '2026-03-01', day: '2026-03-15', v: 2, custom: [], dh: {},
    open: { count: 0, stop: 100 }, tas: { step: 0, count: 0, busy: false }, joinH: 9, ...over,
  };
}

/** Put a profile in localStorage before the page scripts run. Only when nothing is stored yet, so reloads keep state. */
export async function seedState(page, over = {}) {
  await page.addInitScript((s) => {
    if (!localStorage.getItem('falah_v1')) localStorage.setItem('falah_v1', JSON.stringify(s));
  }, fakeProfile(over));
}

/** The parsed `falah_v1` object, or null. */
export const readState = (page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('falah_v1') || 'null'));

/** A day with all five prayers recorded. */
export const FULL_DAY = {
  fajr: { at: 1 }, dhuhr: { at: 1 }, asr: { at: 1 }, maghrib: { at: 1 }, isha: { at: 1 },
};

/** Wait until the onboarding scene at this step is the active one. */
export async function expectStep(page, expect, step) {
  await expect(page.locator(`#${SCENES[step]}.on`)).toHaveCount(1);
}

/** Tap a control inside the app screens (open shadow root on #fx). */
export const inApp = (page, sel) => page.locator(`#fx ${sel}`);

/**
 * Walk onboarding with real taps from Welcome up to (and including) arriving on `toStep`.
 * Steps 0..11 as in SCENES. Does not type the code.
 */
export async function walkTo(page, expect, toStep, { gender = 'm', name = 'Test', email = 'test@example.com', url = BASE + '/' } = {}) {
  const at = async (n) => { await expect(page.locator(`#${SCENES[n]}.on`)).toHaveCount(1); };
  await page.goto(url);
  await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 }); // after the full splash
  if (toStep === 0) return;
  await tap(page, page.locator('#go0')); await at(1);
  if (toStep === 1) return;
  await page.locator('#name').fill(name);
  await tap(page, page.locator('#go1')); await at(2);
  if (toStep === 2) return;
  await tap(page, page.locator(`.gcard[data-g="${gender}"]`)); await at(3);
  if (toStep === 3) return;
  await expect(page.locator('#bsheet.open')).toHaveCount(1);
  await closeDobSheet(page, expect);
  await tap(page, page.locator('#go3')); await at(4);
  if (toStep === 4) return;
  await tap(page, page.locator('#go4')); await at(5);
  if (toStep === 5) return;
  await tap(page, page.locator('#goCity')); await at(6);
  if (toStep === 6) return;
  await tap(page, page.locator('#go5')); await at(7);
  if (toStep === 7) return;
  await tap(page, page.locator('.hcard[data-h="some"]')); await at(8);
  if (toStep === 8) return;
  await tap(page, page.locator('#goRem')); await at(9);
  if (toStep === 9) return;
  await tap(page, page.locator('#go6')); await at(10);
  if (toStep === 10) return;
  await page.locator('#aemail').fill(email);
  await expect(page.locator('#goAcc')).toBeEnabled();
  await tap(page, page.locator('#goAcc')); await at(11);
}

/** Type six digits into the code box one key at a time. */
export async function typeCode(page, expect, code = '123456') {
  await expect(page.locator('#sCode.on')).toHaveCount(1);
  await page.locator('#code').focus();
  await page.locator('#code').pressSequentially(code, { delay: 40 });
}

/** Step the date-of-birth sheet through day, month, year, and wait until it has slid fully off the screen. */
export async function closeDobSheet(page, expect) {
  for (let i = 0; i < 3; i++) await tap(page, page.locator('#bnext'));
  await expect(page.locator('#bsheet.open')).toHaveCount(0);
  await expect.poll(async () => (await page.locator('#bsheet').boundingBox()).y).toBeGreaterThanOrEqual(844);
}

// ---- Added in S-9: for the visual specs. Nothing above was changed. ----

/**
 * Walk onboarding with real taps from Welcome to the code step. After arriving on each step n (0..11),
 * calls `onStep(n)` and waits for it, so a spec can look at every screen in one walk.
 */
export async function walkAll(page, expect, onStep, { gender = 'm', name = 'Test', email = 'test@example.com', url = BASE + '/' } = {}) {
  const at = async (n) => { await expect(page.locator(`#${SCENES[n]}.on`)).toHaveCount(1); await onStep(n); };
  await page.goto(url);
  await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 });
  await onStep(0);
  await tap(page, page.locator('#go0')); await at(1);
  await page.locator('#name').fill(name);
  await tap(page, page.locator('#go1')); await at(2);
  await tap(page, page.locator(`.gcard[data-g="${gender}"]`)); await at(3);
  await expect(page.locator('#bsheet.open')).toHaveCount(1);
  await closeDobSheet(page, expect);
  await tap(page, page.locator('#go3')); await at(4);
  await tap(page, page.locator('#go4')); await at(5);
  await tap(page, page.locator('#goCity')); await at(6);
  await tap(page, page.locator('#go5')); await at(7);
  await tap(page, page.locator('.hcard[data-h="some"]')); await at(8);
  await tap(page, page.locator('#goRem')); await at(9);
  await tap(page, page.locator('#go6')); await at(10);
  await page.locator('#aemail').fill(email);
  await expect(page.locator('#goAcc')).toBeEnabled();
  await tap(page, page.locator('#goAcc')); await at(11);
}
