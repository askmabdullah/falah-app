// Visual goldens (S-9). Candidates until tests/visual/APPROVED.md lists a screen with the owner's name and date.
// Only approved screens are compared. VISUAL_ALL=1 compares every candidate. --update-snapshots writes every candidate.
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../helpers/fixtures.mjs';
import { tap, seedState, inApp, walkAll, BASE, NOON, MORNING, FULL_DAY } from '../helpers/app.mjs';

const dir = fileURLToPath(new URL('.', import.meta.url));
const ALL = !!process.env.VISUAL_ALL;
const approvedFile = dir + 'APPROVED.md';
const ONB = ['welcome', 'name', 'gender', 'dob', 'country', 'city', 'school', 'salah', 'reminders', 'ready', 'signup', 'code'];
const KNOWN_IDS = [
  'splash', ...ONB,
  'today-morning', 'today-noon', 'today-evening',
  'sheet-prayed', 'sheet-missed',
  ...['today', 'masjid', 'circle', 'streak', 'more'].map((t) => `tab-brothers-${t}`),
  ...['today', 'circle', 'days', 'streak', 'more'].map((t) => `tab-sisters-${t}`),
];
function parseApproved(text) {
  const ids = [];
  const errors = [];
  for (const [i, raw] of text.split('\n').entries()) {
    const l = raw.trim();
    if (!l || l.startsWith('#') || l.startsWith('`') || !l.startsWith('-')) continue;
    const m = l.match(/^- ([a-z0-9-]+) \| \S.* \| \d{4}-\d{2}-\d{2}$/);
    if (!m) {
      errors.push(`tests/visual/APPROVED.md line ${i + 1} is not a valid approval line (want: - <id> | <name> | YYYY-MM-DD): ${l}`);
      continue;
    }
    if (!KNOWN_IDS.includes(m[1])) {
      errors.push(`tests/visual/APPROVED.md line ${i + 1}: unknown screen id "${m[1]}". Valid ids: ${KNOWN_IDS.join(', ')}`);
      continue;
    }
    ids.push(m[1]);
  }
  return { ids, errors };
}
const parsed = existsSync(approvedFile) ? parseApproved(readFileSync(approvedFile, 'utf8')) : { ids: [], errors: [] };
const approved = new Set(parsed.ids);
const want = (id) => ALL || approved.has(id);

const EVENING = '2026-03-15T18:40:00+05:00';
const OPTS = { maxDiffPixelRatio: 0.002, animations: 'disabled', caret: 'hide' };
const days = { '2026-03-14': FULL_DAY, '2026-03-13': FULL_DAY, '2026-03-12': FULL_DAY };
// Open the app on Today and wait until the launch splash has left the layout (it covers Today until then).
const openToday = async (page, over) => {
  await seedState(page, over); await page.goto(BASE + '/');
  await expect(inApp(page, '.scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
  await expect(page.locator('#splash.off')).toHaveCount(1, { timeout: 8000 });
};
const settle = async (page) => { await page.evaluate(() => document.fonts.ready); await page.waitForTimeout(400); };
// `mask` boxes hide things that move on their own (the globe canvas turns every frame and no CSS switch stops it).
const shot = async (page, id, mask = []) => { await settle(page); await expect(page).toHaveScreenshot(id + '.png', { ...OPTS, mask }); };

test('approved goldens', async () => {
  if (parsed.errors.length) throw new Error(parsed.errors.join('\n'));
  console.log(ALL
    ? `visual: comparing ALL candidates (VISUAL_ALL or update mode).`
    : approved.size ? `visual: comparing ${approved.size} approved screen(s): ${[...approved].join(', ')}`
      : 'visual: no approved goldens yet (tests/visual/APPROVED.md is empty). Nothing is compared.');
});

// ---- splash: Playwright freezes CSS animations at their first frame, so the wave frame is stable ----
// The full splash runs intro() after 2300 ms (js/boot.js), which adds .gone then .off.
// Take the shot while #splash is visible and intro() has not started, so a slow runner cannot race the timer.
if (want('splash')) test('splash', async ({ page }) => {
  await page.goto(BASE + '/');
  await expect(page.locator('#splash:not(.gone):not(.off)')).toBeVisible();
  await shot(page, 'splash');
  await expect(page.locator('#splash:not(.gone):not(.off)')).toBeVisible();
});

// ---- onboarding: one walk with real taps, a screenshot on each wanted step ----
if (ONB.some(want)) test('onboarding screens', async ({ page }) => {
  test.setTimeout(120000);
  await walkAll(page, expect, async (n) => {
    if (!want(ONB[n])) return;
    if (ONB[n] === 'country') await page.waitForTimeout(1500); // the distance counter counts up first
    await shot(page, ONB[n], ONB[n] === 'country' ? [page.locator('#globe')] : []);
   });
});

// ---- Today: three times of day ----
for (const [id, at] of [['today-morning', MORNING], ['today-noon', NOON], ['today-evening', EVENING]]) {
  if (!want(id)) continue;
  test.describe(id, () => {
    test.use({ clockAt: at });
    test(id, async ({ page }) => {
      await openToday(page, { days });
      await shot(page, id);
    });
  });
}

// ---- sheets ----
if (want('sheet-prayed')) test('I prayed sheet', async ({ page }) => {
  await openToday(page, { days });
  await tap(page, inApp(page, 'section[aria-label="Current prayer"] button'));
  await expect(inApp(page, '.sh.on')).toHaveCount(1);
  await shot(page, 'sheet-prayed');
});
if (want('sheet-missed')) test('missed sheet', async ({ page }) => {
  await openToday(page, { days });
  await tap(page, inApp(page, '[data-chip="fajr"]'));
  await expect(inApp(page, '.sh.on')).toHaveCount(1);
  await shot(page, 'sheet-missed');
});

// ---- the five tabs, brothers and sisters ----
const NAV = {
  m: { who: 'brothers', tabs: ['today', 'masjid', 'circle', 'streak', 'more'], screens: ['today', 'mempty', 'cempty', 'streak', 'more'] },
  f: { who: 'sisters', tabs: ['today', 'circle', 'days', 'streak', 'more'], screens: ['today', 'cempty', 'mydays', 'streak', 'more'] },
};
for (const [g, n] of Object.entries(NAV)) {
  const ids = n.tabs.map((t) => `tab-${n.who}-${t}`);
  if (!ids.some(want)) continue;
  test(`tabs, ${n.who}`, async ({ page }) => {
    await openToday(page, { gender: g, days });
    const links = inApp(page, '.navw nav a');
    for (let i = 0; i < 5; i++) {
      await tap(page, links.nth(i));
      await expect(inApp(page, `.scr[data-id="${n.screens[i]}"]`)).toBeVisible();
      if (want(ids[i])) await shot(page, ids[i]);
    }
  });
}
