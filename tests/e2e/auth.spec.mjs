import { readFileSync, existsSync, statSync } from 'node:fs';
import { join, extname, normalize } from 'node:path';
import { test, expect } from '../helpers/fixtures.mjs';
import { walkTo, typeCode, readState, expectStep } from '../helpers/app.mjs';
import { root } from '../helpers/load.mjs';

const PROD = 'http://falah-app-eta.vercel.app';
const PREVIEW = 'http://falah-app-git-test-askmabdullah.vercel.app';
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2',
  '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8',
};

/** Serve the repo's own files under the given origin (production or preview host), with no network. */
async function serveFromDisk(page, origin) {
  await page.route(origin + '/**', async (route) => {
    let p = decodeURIComponent(new URL(route.request().url()).pathname);
    if (p.endsWith('/')) p += 'index.html';
    const file = normalize(join(root, p));
    if (!file.startsWith(root) || !existsSync(file) || !statSync(file).isFile()) {
      return route.fulfill({ status: 404, body: 'Not found' });
    }
    const type = p === '/manifest.json' ? 'application/manifest+json' : MIME[extname(file)] || 'application/octet-stream';
    return route.fulfill({ status: 200, contentType: type, body: readFileSync(file) });
  });
}

test('on the production host the fake code is refused and Today never mounts', async ({ page }) => {
  await serveFromDisk(page, PROD);
  const hosts = new Set();
  page.on('request', (r) => hosts.add(new URL(r.url()).host));

  await walkTo(page, expect, 11, { url: PROD + '/' });
  expect(await page.evaluate(() => location.hostname)).toBe('falah-app-eta.vercel.app');
  expect([...hosts]).toEqual(['falah-app-eta.vercel.app']); // nothing went to the real network

  await typeCode(page, expect, '123456');

  // Refused: the code box is marked wrong and the user stays on the code step.
  await expect(page.locator('#otp.bad')).toHaveCount(1);
  await expect(page.locator('#omsg.err')).toHaveCount(1);
  await expect(page.locator('#otp.ok')).toHaveCount(0);
  // Wait past the 1.5 s success path: nothing may mount afterwards.
  await page.waitForTimeout(2500);
  await expectStep(page, expect, 11);
  await expect(page.locator('#fx.on')).toHaveCount(0);
  expect(await page.locator('#fx').evaluate((h) => h.shadowRoot.querySelector('.fr'))).toBeNull();
  expect(await readState(page)).toBeNull();
});

test('on a preview host the same flow succeeds and the user reaches Today', async ({ page }) => {
  await serveFromDisk(page, PREVIEW);
  const hosts = new Set();
  page.on('request', (r) => hosts.add(new URL(r.url()).host));

  await walkTo(page, expect, 11, { url: PREVIEW + '/' });
  expect(await page.evaluate(() => location.hostname)).toBe('falah-app-git-test-askmabdullah.vercel.app');
  await typeCode(page, expect, '123456');

  await expect(page.locator('#otp.ok')).toHaveCount(1);
  await expect(page.locator('#fx.on')).toHaveCount(1, { timeout: 8000 });
  await expect(page.locator('#fx .scr[data-id="today"]')).toBeVisible();
  expect(await readState(page)).not.toBeNull();
  expect([...hosts]).toEqual(['falah-app-git-test-askmabdullah.vercel.app']);
});
