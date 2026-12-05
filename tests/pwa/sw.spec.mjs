// Gate 10 (part): the service worker. boot.js registers sw.js only on https (by design), so on
// localhost these tests register it themselves with navigator.serviceWorker.register('sw.js').
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import vm from 'node:vm';
import { test as base } from '@playwright/test';
import { test, expect } from '../helpers/fixtures.mjs';
import { root } from '../helpers/load.mjs';
import { BASE, NOON, seedState, freezeClock, collectConsole } from '../helpers/app.mjs';

// KNOWN PRODUCT GAP (see tests/pwa/KNOWN-A11Y-GAPS.md, "Offline"): the Urdu font is not in the SW SHELL
// list and the first visit is not controlled by the worker, so it is not cached. Offline, the browser
// asks for it and the request fails. This is the ONLY failure the offline tests tolerate, by exact URL.
const KNOWN_OFFLINE_FAILURES = [
  'request failed: ' + BASE + '/fonts/NotoNastaliqUrdu-arabic-c1303a.woff2 net::ERR_FAILED',
  'console error: Failed to load resource: net::ERR_FAILED',
];
// Same as the shared fixture, except that the known offline failures above are allowed.
const offlineTest = base.extend({
  page: async ({ page }, use) => {
    await freezeClock(page, NOON);
    const seen = collectConsole(page);
    await use(page);
    // The font URL line is tolerated as often as needed, but the generic console line at most once per
    // tolerated request URL (one font, so one line).
    const toleratedUrls = seen.problems.filter((p) => p === KNOWN_OFFLINE_FAILURES[0]).length > 0 ? 1 : 0;
    let genericLeft = toleratedUrls;
    const unexpected = seen.problems.filter((p) => {
      if (p === KNOWN_OFFLINE_FAILURES[0]) return false;
      if (p === KNOWN_OFFLINE_FAILURES[1] && genericLeft > 0) { genericLeft--; return false; }
      return true;
    });
    expect(unexpected, 'unexpected console problems offline').toEqual([]);
  },
});

// Evaluate the real sw.js in a vm to read VERSION and the SHELL list the SW itself computes.
const swSource = readFileSync(join(root, 'sw.js'), 'utf8');
const sandbox = { self: { addEventListener() {} }, location: { origin: BASE }, URL };
vm.createContext(sandbox);
vm.runInContext(swSource, sandbox);
const VERSION = sandbox.VERSION;
const SHELL = [...sandbox.SHELL];

/** Register sw.js and wait until the worker of that registration is activated. */
async function registerAndActivate(page) {
  await page.evaluate(async () => {
    const reg = await navigator.serviceWorker.register('sw.js');
    const worker = reg.installing || reg.waiting || reg.active;
    if (worker.state !== 'activated') {
      await new Promise((res, rej) => {
        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') res();
          if (worker.state === 'redundant') rej(new Error('service worker became redundant'));
        });
      });
    }
  });
}

test.describe('service worker', () => {
  test('VERSION and SHELL are read from sw.js', () => {
    expect(VERSION).toMatch(/^\d+\.\d+\.\d+/);
    expect(SHELL.length).toBeGreaterThan(10);
  });

  test('SHELL covers every local file index.html loads, plus the manifest and its icons', () => {
    const html = readFileSync(join(root, 'index.html'), 'utf8');
    const refs = [...html.matchAll(/<(?:link|script)\b[^>]*?\b(?:href|src)="([^"#]+)"/g)].map((m) => m[1]).filter((u) => !/^(https?:)?\/\//.test(u));
    expect(refs.length).toBeGreaterThan(5);
    const shell = new Set(SHELL.map((f) => new URL(f, BASE + '/').href));
    for (const u of [...refs, 'manifest.json']) expect(shell.has(new URL(u, BASE + '/').href), `${u} is in SHELL`).toBe(true);
  });

  test('cache is falah-<VERSION> and holds every SHELL file', async ({ page }) => {
    await page.goto(BASE + '/');
    await registerAndActivate(page);
    const names = await page.evaluate(() => caches.keys());
    expect(names).toEqual([`falah-${VERSION}`]);
    const cached = await page.evaluate(async (name) => (await (await caches.open(name)).keys()).map((r) => r.url), `falah-${VERSION}`);
    for (const f of SHELL) {
      const url = new URL(f, BASE + '/').href;
      expect(cached, `${f} is cached`).toContain(url);
    }
  });

  offlineTest('a fresh visitor, offline, still gets the Welcome screen', async ({ page, context }) => {
    await page.goto(BASE + '/');
    await registerAndActivate(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page).toHaveTitle('Falah');
    await expect(page.locator('#s0.on')).toHaveCount(1, { timeout: 8000 });
    await expect(page.locator('#go0')).toBeVisible();
  });

  offlineTest('a returning user, offline, sees Today with five prayer chips', async ({ page, context }) => {
    await seedState(page);
    await page.goto(BASE + '/');
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
    await registerAndActivate(page);
    await context.setOffline(true);
    await page.reload();
    await expect(page).toHaveTitle('Falah');
    await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible({ timeout: 8000 });
    await expect(page.locator('#fx [data-chip]')).toHaveCount(5);
  });

  test('activating a worker deletes old caches (a fake falah-0.0.0)', async ({ page }) => {
    await page.goto(BASE + '/');
    await registerAndActivate(page);
    // Start over: unregister, remove every cache, plant the old one, register again.
    // An unregistered worker stays alive while a page it controls is open, so leave and come back
    // first, otherwise register() would just revive the old worker without a new install.
    await page.evaluate(async () => {
      for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister();
      for (const k of await caches.keys()) await caches.delete(k);
      const old = await caches.open('falah-0.0.0');
      await old.put('/old.txt', new Response('old'));
    });
    await page.goto('about:blank');
    await page.goto(BASE + '/');
    expect(await page.evaluate(() => caches.keys())).toEqual(['falah-0.0.0']);
    await registerAndActivate(page);
    const names = await page.evaluate(() => caches.keys());
    expect(names).not.toContain('falah-0.0.0');
    expect(names).toContain(`falah-${VERSION}`);
  });
});
