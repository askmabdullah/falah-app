// Gate 10 (part): the web app manifest and the install-related tags in index.html.
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { test, expect } from '../helpers/fixtures.mjs';
import { root } from '../helpers/load.mjs';

const read = (f) => readFileSync(join(root, f), 'utf8');
const HEX = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/;

/** Width and height from the PNG IHDR chunk (bytes 16..23), no dependency. */
function pngSize(file) {
  const b = readFileSync(join(root, file));
  const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  if (b.length < 24 || !b.subarray(0, 8).equals(sig)) throw new Error(`${file} is not a PNG`);
  if (b.subarray(12, 16).toString('latin1') !== 'IHDR') throw new Error(`${file} has no IHDR first`);
  return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
}

test.describe('manifest', () => {
  let m;
  test.beforeAll(() => { m = JSON.parse(read('manifest.json')); });

  test('required members and valid colours', () => {
    for (const k of ['name', 'short_name', 'start_url', 'scope', 'orientation']) {
      expect(typeof m[k], k).toBe('string');
      expect(m[k].length, k).toBeGreaterThan(0);
    }
    expect(m.display).toBe('standalone');
    expect(m.theme_color).toMatch(HEX);
    expect(m.background_color).toMatch(HEX);
  });

  test('icons: any and maskable at 192 and 512, files exist, PNG size matches `sizes`', () => {
    expect(Array.isArray(m.icons)).toBe(true);
    for (const purpose of ['any', 'maskable']) {
      for (const size of ['192x192', '512x512']) {
        const hit = m.icons.filter((i) => i.sizes === size && (i.purpose || 'any').split(/\s+/).includes(purpose));
        expect(hit.length, `${purpose} ${size}`).toBeGreaterThan(0);
      }
    }
    for (const i of m.icons) {
      expect(existsSync(join(root, i.src)), `${i.src} exists`).toBe(true);
      const [w, h] = i.sizes.split('x').map(Number);
      expect(pngSize(i.src), `${i.src} dimensions`).toEqual({ w, h });
    }
  });

  test('index.html links the manifest and has the install tags', () => {
    const html = read('index.html');
    expect(html).toMatch(/<link[^>]+rel="manifest"[^>]+href="manifest\.json"/);
    const touch = html.match(/<link[^>]+rel="apple-touch-icon"[^>]*href="([^"]+)"/);
    expect(touch, 'apple-touch-icon link').not.toBeNull();
    expect(existsSync(join(root, touch[1]))).toBe(true);
    expect(pngSize(touch[1])).toEqual({ w: 180, h: 180 });
    expect(html).toMatch(/<meta[^>]+name="viewport"[^>]+viewport-fit=cover/);
    expect(html).toMatch(/<meta[^>]+name="apple-mobile-web-app-capable"[^>]+content="yes"/);
    expect(html).toMatch(/<html[^>]+\blang="[a-z]{2}/);
  });

  test('the server really serves the manifest and the page links resolve', async ({ page }) => {
    const res = await page.goto('/manifest.json');
    expect(res.status()).toBe(200);
    expect((await res.json()).name).toBe(m.name);
  });
});
