// Gate 10 (part): deterministic size budgets on a cold load up to Welcome, plus loose timing bounds.
// Budgets live in tools/ci/budgets.json. UPDATE_BUDGETS=1 rewrites them from this run (+10%); CI never sets it.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '../helpers/fixtures.mjs';
import { root } from '../helpers/load.mjs';
import { BASE } from '../helpers/app.mjs';

const BUDGET_FILE = join(root, 'tools', 'ci', 'budgets.json');
const MARGIN = 1.1;

test.describe('performance budgets', () => {
  test('cold load to Welcome: bytes and requests within budget, no long task', async ({ page }) => {
    // Every request must end (finished) and get a size. Failed or unsized requests fail the test.
    let requestCount = 0;
    const sizePromises = [];
    const failed = [];
    page.on('request', () => { requestCount++; });
    page.on('requestfailed', (r) => failed.push(r.url()));
    page.on('requestfinished', (req) => {
      sizePromises.push(req.sizes().then((s) => ({ url: req.url(), type: req.resourceType(), bytes: s.responseBodySize + s.responseHeadersSize })));
    });
    await page.addInitScript(() => {
      window.__longtasks = [];
      try {
        new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__longtasks.push(Math.round(e.duration)); }).observe({ type: 'longtask', buffered: true });
      } catch { /* longtask not supported */ }
    });
    await page.goto(BASE + '/');
    await page.waitForFunction(() => document.querySelector('#s0.on'), null, { timeout: 8000 });
    const toWelcome = await page.evaluate(() => Math.round(performance.now()));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(500);

    const seen = await Promise.all(sizePromises);
    expect(failed, 'requests that failed').toEqual([]);
    expect(seen.length, 'sized requests equal all requests').toBe(requestCount);

    const ext = (u) => new URL(u).pathname.split('.').pop();
    const sum = (f) => seen.filter(f).reduce((a, r) => a + r.bytes, 0);
    const now = {
      totalBytes: sum(() => true),
      requests: seen.length,
      jsBytes: sum((r) => ext(r.url) === 'js'),
      cssBytes: sum((r) => ext(r.url) === 'css'),
      fontBytes: sum((r) => /woff2?|ttf|otf/.test(ext(r.url))),
    };
    const longtasks = await page.evaluate(() => window.__longtasks);
    console.log('cold load numbers:', JSON.stringify(now), 'time to Welcome (ms):', toWelcome, 'long tasks (ms):', JSON.stringify(longtasks));

    if (process.env.UPDATE_BUDGETS === '1') {
      const out = { note: 'Cold load of index.html until Welcome, from tests/pwa/perf.spec.mjs. Each value is the measured number plus 10 percent. Regenerate with UPDATE_BUDGETS=1.' };
      for (const [k, v] of Object.entries(now)) out[k] = Math.ceil(v * MARGIN);
      writeFileSync(BUDGET_FILE, JSON.stringify(out, null, 2) + '\n');
    }
    expect(existsSync(BUDGET_FILE), 'tools/ci/budgets.json exists (create it with UPDATE_BUDGETS=1)').toBe(true);
    const budget = JSON.parse(readFileSync(BUDGET_FILE, 'utf8'));
    for (const [k, v] of Object.entries(now)) {
      expect(typeof budget[k], `budget for ${k}`).toBe('number');
      expect(v, `${k} (budget ${budget[k]})`).toBeLessThanOrEqual(budget[k]);
    }

    expect(toWelcome, 'time to Welcome in ms').toBeLessThan(5000);
    expect(Math.max(0, ...longtasks), 'longest long task in ms').toBeLessThan(500);
    if (Math.max(0, ...longtasks) > 200) console.log('WARNING: a long task above 200 ms:', JSON.stringify(longtasks));
  });
});
