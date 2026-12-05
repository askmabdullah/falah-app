// Gate 10 (part): structural accessibility checks without axe (no new dependency).
// Where the product fails a rule today, the failure is recorded in a11y-known.json (and explained in
// KNOWN-A11Y-GAPS.md). The test fails on any NEW violation and when an old kind grows in number.
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test, expect } from '../helpers/fixtures.mjs';
import { tap, closeDobSheet, walkTo, seedState, BASE, SCENES } from '../helpers/app.mjs';
import { auditInPage } from './a11y-lib.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const knownFile = JSON.parse(readFileSync(join(here, 'a11y-known.json'), 'utf8')); // { max, entries: [{ screen, selector, rule, count, reason }] }
const known = knownFile.entries;

const keyOf = (screen, v) => `${screen} | ${v.rule} | ${v.selector}`;

function compareToKnown(results, { onlyScreens } = {}) {
  const have = new Map();
  for (const [screen, r] of Object.entries(results)) for (const v of r.violations) have.set(keyOf(screen, v), (have.get(keyOf(screen, v)) || 0) + 1);
  const allowed = new Map(known.map((k) => [keyOf(k.screen, k), k.count ?? 1]));
  const problems = [];
  for (const [k, n] of have) {
    if (!allowed.has(k)) problems.push(`NEW violation: ${k} (x${n})`);
    else if (n > allowed.get(k)) problems.push(`MORE violations of a known kind: ${k} (${n} > ${allowed.get(k)})`);
  }
  // A stale entry (nothing in this run matches it) must be deleted, so the list can only shrink by itself.
  for (const k of known) {
    if (onlyScreens && !onlyScreens.includes(k.screen)) continue;
    if (!have.has(keyOf(k.screen, k))) problems.push(`STALE allowlist entry, it no longer occurs: ${keyOf(k.screen, k)}. Delete it from a11y-known.json and lower "max".`);
  }
  return problems;
}

test.describe('accessibility (structural)', () => {
  test('the allowlist did not grow', () => {
    expect(known.length, 'a11y-known.json has more entries than "max". Fix the product, or raise "max" on purpose so the diff shows it.').toBeLessThanOrEqual(knownFile.max);
  });

  test('Welcome, every onboarding step and Today: names, alt, unique ids, no new violations', async ({ page }, info) => {
    const results = {};
    const snap = async (step) => {
      await page.waitForTimeout(700); // let the scene finish moving in
      results[SCENES[step]] = await page.evaluate(auditInPage);
    };
    const at = (n) => expect(page.locator(`#${SCENES[n]}.on`)).toHaveCount(1);
    // One walk with real taps, auditing each step as it appears (same route as walkTo).
    await walkTo(page, expect, 0); await snap(0);
    await tap(page, page.locator('#go0')); await at(1); await snap(1);
    await page.locator('#name').fill('Test');
    await tap(page, page.locator('#go1')); await at(2); await snap(2);
    await tap(page, page.locator('.gcard[data-g="m"]')); await at(3);
    await expect(page.locator('#bsheet.open')).toHaveCount(1); await snap(3);
    await closeDobSheet(page, expect);
    await tap(page, page.locator('#go3')); await at(4); await snap(4);
    await tap(page, page.locator('#go4')); await at(5); await snap(5);
    await tap(page, page.locator('#goCity')); await at(6); await snap(6);
    await tap(page, page.locator('#go5')); await at(7); await snap(7);
    await tap(page, page.locator('.hcard[data-h="some"]')); await at(8); await snap(8);
    await tap(page, page.locator('#goRem')); await at(9); await snap(9);
    await tap(page, page.locator('#go6')); await at(10); await snap(10);
    await page.locator('#aemail').fill('test@example.com');
    await expect(page.locator('#goAcc')).toBeEnabled();
    await tap(page, page.locator('#goAcc')); await at(11); await snap(11);
    const p2 = await page.context().newPage();
    await seedState(p2);
    await p2.clock.setFixedTime(new Date('2026-03-15T13:00:00+05:00'));
    await p2.goto(BASE + '/');
    await expect(p2.locator('#fx .scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
    results.today = await p2.evaluate(auditInPage);
    await p2.close();

    // The checker must have looked at something on every screen, otherwise "no violations" proves nothing.
    for (const [screen, r] of Object.entries(results)) expect(r.checked, `controls checked on ${screen}`).toBeGreaterThan(0);

    // Recorded findings (not asserted, the design decides): visible h1 per screen and the text fields.
    const h1 = Object.fromEntries(Object.entries(results).map(([k, r]) => [k, r.visibleH1]));
    info.annotations.push({ type: 'h1-per-screen', description: JSON.stringify(h1) });
    console.log('visible h1 per screen:', JSON.stringify(h1));
    console.log('text fields:', JSON.stringify(results.sAcc.fields));
    console.log('violations found:', Object.values(results).reduce((n, r) => n + r.violations.length, 0), 'allowlisted entries:', known.length);

    // Tab-reach entries are checked by the Tab test below.
    expect(compareToKnown(results, { onlyScreens: Object.keys(results) }).filter((x) => !x.includes('tab-reaches-inactive-scene'))).toEqual([]);

    // The email and code fields have the right input hints.
    const f = Object.fromEntries(results.sAcc.fields.map((x) => [x.selector, x]));
    expect(f['input#aemail']).toMatchObject({ type: 'email', autocomplete: 'email', inputmode: 'email' });
    expect(f['input#code']).toMatchObject({ autocomplete: 'one-time-code', inputmode: 'numeric' });
  });

  test('Welcome: every visible control is reachable with Tab; controls of other scenes are recorded', async ({ page }) => {
    await walkTo(page, expect, 0);
    await page.waitForTimeout(700);
    const label = `(el) => el.id || el.getAttribute('data-l') || el.getAttribute('data-g') || el.getAttribute('data-h') || el.textContent.trim().slice(0, 12)`;
    const wanted = await page.evaluate(`(() => {
      const label = ${label};
      const vis = (el) => el.getClientRects().length > 0 && getComputedStyle(el).visibility !== 'hidden';
      return [...document.querySelectorAll('#s0 button, #s0 a[href], #s0 input, #s0 select, #s0 [tabindex]:not([tabindex="-1"])')].filter(vis).map(label);
    })()`);
    expect(wanted.length, 'Welcome has focusable controls').toBeGreaterThan(0);
    const reached = [];
    const leaks = known.filter((k) => k.screen === 's0' && k.rule === 'tab-reaches-inactive-scene').map((k) => k.selector);
    // Press at least visible + known leaks + 10 times, and keep going until the cycle has wrapped, then one more
    // full cycle to prove it repeats (so a leak beyond the known list cannot hide). Hard cap 400.
    const minPresses = wanted.length + leaks.length + 10;
    let cycle = 0;
    for (let i = 0; i < 400; i++) {
      await page.keyboard.press('Tab');
      reached.push(await page.evaluate(`(${label})(document.activeElement)`));
      if (!cycle) { const first = reached.indexOf(reached[i]); if (first !== i) cycle = i; }
      if (cycle && reached.length >= Math.max(minPresses, cycle * 2)) break;
    }
    console.log('Welcome controls:', JSON.stringify(wanted), 'reached by Tab:', JSON.stringify(reached));
    // Tab cycles, so the reached list repeats. Every press is kept (no Set). One full cycle must be exactly
    // the visible controls plus the known leaks, each in order, and the next presses must repeat the cycle
    // (proves the cycle wrapped and no further leak exists).
    for (let i = 1; i < reached.length; i++) expect(reached[i], `Tab did not move at press ${i}`).not.toBe(reached[i - 1]);
    const firstPass = [];
    for (const r of reached) { if (firstPass.includes(r)) break; firstPass.push(r); }
    const n = firstPass.length;
    expect(n, 'Tab cycle wrapped within the presses').toBeLessThan(reached.length);
    expect(firstPass.filter((r) => wanted.includes(r)), 'visible controls in Tab order').toEqual(wanted.filter((w) => firstPass.includes(w)));
    expect(firstPass.filter((r) => !wanted.includes(r)), 'leaked controls, exactly the known list, in order').toEqual(leaks);
    expect([...firstPass].sort(), 'controls reached by one full Tab cycle').toEqual([...wanted, ...leaks].sort());
    for (let i = n; i < reached.length; i++) expect(reached[i], `press ${i} repeats the cycle`).toBe(firstPass[i % n]);
  });
});
