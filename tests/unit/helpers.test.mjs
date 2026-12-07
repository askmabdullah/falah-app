import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tap, freezeClock, collectConsole } from '../helpers/app.mjs';

function fakePage() {
  const handlers = {};
  const taps = [];
  return {
    taps, handlers, clock: { fixed: null, async setFixedTime(d) { this.fixed = d; } },
    touchscreen: { async tap(x, y) { taps.push([x, y]); } },
    on(ev, fn) { handlers[ev] = fn; },
  };
}

test('tap scrolls, then taps the centre with the touchscreen and never clicks', async () => {
  const page = fakePage();
  const calls = [];
  const loc = {
    async scrollIntoViewIfNeeded() { calls.push('scroll'); },
    async boundingBox() { calls.push('box'); return { x: 10, y: 20, width: 100, height: 40 }; },
    click() { throw new Error('click must not be used'); },
  };
  await tap(page, loc);
  assert.deepEqual(calls, ['scroll', 'box', 'box']); // first read, then one settle check (box unchanged)
  assert.deepEqual(page.taps, [[60, 40]]);
});

test('tap throws when the element has no box', async () => {
  const loc = { async scrollIntoViewIfNeeded() {}, async boundingBox() { return null; } };
  await assert.rejects(() => tap(fakePage(), loc), /bounding box/);
});

test('freezeClock uses page.clock.setFixedTime', async () => {
  const page = fakePage();
  await freezeClock(page, '2026-03-15T09:00:00Z');
  assert.equal(page.clock.fixed.toISOString(), '2026-03-15T09:00:00.000Z');
});

test('collectConsole records errors, warnings, page errors, failed requests and 4xx/5xx', () => {
  const page = fakePage();
  const c = collectConsole(page);
  page.handlers.console({ type: () => 'log', text: () => 'fine' });
  page.handlers.console({ type: () => 'error', text: () => 'boom' });
  page.handlers.console({ type: () => 'warning', text: () => 'careful' });
  page.handlers.pageerror(new Error('uncaught'));
  page.handlers.requestfailed({ url: () => 'http://x/a', failure: () => ({ errorText: 'net::ERR' }) });
  page.handlers.response({ status: () => 200, url: () => 'http://x/ok' });
  page.handlers.response({ status: () => 404, url: () => 'http://x/missing' });
  page.handlers.response({ status: () => 500, url: () => 'http://x/err' });
  assert.equal(c.problems.length, 6);
  assert.ok(c.problems.some((p) => p.includes('boom')) && c.problems.some((p) => p.includes('404')));
});
