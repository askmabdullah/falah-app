import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadTimes, root } from '../helpers/load.mjs';

const ctx = loadTimes();
const times = ctx.Falah.times;
const adhan = ctx.adhan;
const cases = JSON.parse(readFileSync(join(root, 'evals/prayer-times.json'), 'utf8'));
const ORDER = ['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'];
const TOL = 0.002;

// Same shape as method() in js/onboarding.js: Object.assign({}, c.m, {asr: 2 (hanafi), code})
const arg = (c) => Object.assign({}, c.method, { asr: 2, code: c.code });
const dt = (c) => { const [y, m, d] = c.date.split('-').map(Number); return { y, m, d }; };
const run = (c) => times(c.lat, c.lng, c.tz, dt(c), arg(c));

test('regression snapshots exist for every country code and one angles-only country', () => {
  const codes = new Set(cases.map((c) => c.code));
  for (const k of ['PK', 'IN', 'BD', 'SA', 'EG', 'MY', 'US', 'TR', 'GB', 'MA', 'IR', 'ID']) assert.ok(codes.has(k), k);
  assert.ok(cases.every((c) => c.kind === 'regression'));
});

for (const c of cases) {
  test(`regression ${c.id}`, () => {
    const t = run(c);
    for (const k of ORDER) assert.ok(Math.abs(t[k] - c.expected[k]) <= TOL, `${c.id} ${k}: got ${t[k]}, expected ${c.expected[k]}`);
  });
  test(`order and finite ${c.id}`, () => {
    const t = run(c);
    for (const k of ORDER) assert.ok(Number.isFinite(t[k]), `${c.id} ${k} is ${t[k]}`);
    for (let i = 1; i < ORDER.length; i++) assert.ok(t[ORDER[i - 1]] < t[ORDER[i]], `${c.id}: ${ORDER[i - 1]} < ${ORDER[i]}`);
  });
}

test('Asr is Hanafi: later than the standard Asr from adhan for the same inputs', () => {
  for (const c of cases) {
    const co = new adhan.Coordinates(c.lat, c.lng);
    const p = adhan.CalculationMethod.Karachi();
    p.madhab = adhan.Madhab.Shafi;
    const d = dt(c);
    const pt = new adhan.PrayerTimes(co, new Date(d.y, d.m - 1, d.d), p);
    const std = (pt.asr.getTime() - Date.UTC(d.y, d.m - 1, d.d)) / 36e5 + c.tz;
    const diff = run(c).asr - std;
    assert.ok(diff > 0.3 && diff < 2.5, `${c.id}: Hanafi minus standard Asr = ${diff} h`);
  }
});

test('returned object is a copy', () => {
  const c = cases[0];
  const a = run(c);
  const keep = a.fajr;
  a.fajr = 99; a.isha = -1;
  const b = run(c);
  assert.equal(b.fajr, keep);
  assert.notEqual(b.isha, -1);
  b.asr = 0;
  assert.notEqual(run(c).asr, 0);
});

test('caching returns equal values', () => {
  const c = cases[3];
  assert.deepEqual(run(c), run(c));
  const first = run(c);
  assert.deepEqual(first, run(c));
});

test('different method code gives a different cache entry', () => {
  const c = cases.find((x) => x.code === 'PK');
  const a = times(c.lat, c.lng, c.tz, dt(c), { fajr: 18, isha: 18, asr: 2, code: 'PK' });
  const b = times(c.lat, c.lng, c.tz, dt(c), { fajr: 18, isha: 18, asr: 2, code: 'SA' });
  assert.notEqual(a.isha, b.isha);
});

test('month and year boundary: day-change dates are one day apart', () => {
  const byId = Object.fromEntries(cases.map((c) => [c.id, c]));
  const end = run(byId['IN-delhi-year-end']), start = run(byId['IN-delhi-year-start']);
  // Same clock hour, within a few minutes day to day.
  for (const k of ORDER) assert.ok(Math.abs(end[k] - start[k]) < 0.1, k);
  const a = run(byId['PK-lahore-month-end']), b = run(byId['PK-lahore-month-start']);
  for (const k of ORDER) assert.ok(Math.abs(a[k] - b[k]) < 0.3, k);
});

test('half hour offsets (India +5.5, Iran +3.5) give a plausible local clock', () => {
  const byId = Object.fromEntries(cases.map((c) => [c.id, c]));
  const d = run(byId['IN-delhi']);
  assert.ok(d.dhuhr > 12 && d.dhuhr < 12.6, `Delhi dhuhr ${d.dhuhr}`);
  const t = run(byId['IR-tehran']);
  assert.ok(t.dhuhr > 12 && t.dhuhr < 12.6, `Tehran dhuhr ${t.dhuhr}`);
});

// Nepal (+5.75) is not a country in the app's C table, so a quarter-hour offset case is skipped.
// The function only adds `tz` as a number, so the offset is exercised directly instead.
test('quarter hour offset is applied linearly (Nepal is not in the app, so this uses Kathmandu coordinates directly)', () => {
  const o = { fajr: 18, isha: 18, asr: 2, code: 'PK' };
  const a = times(27.7172, 85.324, 5.75, { y: 2026, m: 3, d: 15 }, o);
  const b = times(27.7172, 85.324, 5.5, { y: 2026, m: 3, d: 15 }, o);
  assert.ok(Math.abs(a.dhuhr - b.dhuhr - 0.25) < 1e-9);
  assert.ok(a.dhuhr > 11.5 && a.dhuhr < 12.5);
});

test('high latitude (Oslo, Reykjavik, June and December) is finite', () => {
  const places = [['Oslo', 59.9139, 10.7522, { 6: 2, 12: 1 }], ['Reykjavik', 64.1466, -21.9426, { 6: 0, 12: 0 }]];
  for (const [name, lat, lng, tzs] of places) {
    for (const m of [6, 12]) {
      const t = times(lat, lng, tzs[m], { y: 2026, m, d: 21 }, { fajr: 18, isha: 17, asr: 2, code: 'GB' });
      for (const k of ORDER) assert.ok(Number.isFinite(t[k]), `${name} ${m} ${k} = ${t[k]}`);
      assert.ok(Number.isFinite(t.fajr) && Number.isFinite(t.isha));
    }
  }
});
