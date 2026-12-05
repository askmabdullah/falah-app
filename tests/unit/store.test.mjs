import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadStore, plain } from '../helpers/load.mjs';

// Fake data only. Mirrors the HANDOFF section 7 shape.
const previous = {
  profile: { name: 'Test User', gender: 'm', dob: { d: 1, m: 1, y: 2000 }, country: 'PK', city: 0, gps: null, fiqh: 'hanafi', lang: 0, email: 'test@example.invalid' },
  joined: '2026-01-01', joinH: 9,
  days: { '2026-01-02': { fajr: { at: 5.1, how: 'masjid', rak: 2, late: false }, dhuhr: { at: 12.9, how: 'home', rak: 4, late: false } } },
  custom: [{ name: 'Dhikr', freq: 'daily', days: [1, 2, 3] }],
  masjid: { name: 'Test Masjid', times: { fajr: '05:00', dhuhr: '13:00', jumuah: '13:30', asr: '16:30', maghrib: '18:15', isha: '20:00' } },
  circle: { name: 'Test Circle', kind: 'family', code: 'ABC123', on: true },
  pause: null, pauses: [], resumes: {},
  tas: { count: 3 }, dh: { '2026-01-02': 33 },
};

test('the key is exactly falah_v1', () => {
  const { Store, localStorage } = loadStore();
  assert.equal(Store.key, 'falah_v1');
  Store.save({ a: 1 });
  assert.deepEqual([...localStorage._map.keys()], ['falah_v1']);
});

test('save then load round trip', () => {
  const { Store } = loadStore();
  Store.save({ a: 1, nested: { b: [1, 2] } });
  assert.deepEqual(plain(Store.load()), { a: 1, nested: { b: [1, 2] } });
});

test('load returns null when nothing is stored', () => {
  assert.equal(loadStore().Store.load(), null);
});

test('strips sample, sdays and sim on save', () => {
  const { Store, localStorage } = loadStore();
  Store.save({ keep: 1, sample: true, sdays: [1], sim: { h: 3 } });
  const raw = JSON.parse(localStorage.getItem('falah_v1'));
  assert.deepEqual(raw, { keep: 1 });
});

test('strips sample, sdays and sim on load', () => {
  const { Store, localStorage } = loadStore();
  localStorage.setItem('falah_v1', JSON.stringify({ keep: 1, sample: true, sdays: [1], sim: 1 }));
  assert.deepEqual(plain(Store.load()), { keep: 1 });
});

test('corrupt JSON returns null and does not throw', () => {
  const { Store, localStorage } = loadStore();
  localStorage.setItem('falah_v1', '{not json');
  assert.equal(Store.load(), null);
});

test('storage that throws on setItem does not throw', () => {
  const { Store } = loadStore({ failSet: true });
  assert.doesNotThrow(() => Store.save({ a: 1 }));
});

test('clear removes the key', () => {
  const { Store, localStorage } = loadStore();
  Store.save({ a: 1 });
  Store.clear();
  assert.equal(localStorage.getItem('falah_v1'), null);
  assert.equal(Store.load(), null);
});

test('unknown extra fields are preserved', () => {
  const { Store } = loadStore();
  Store.save({ a: 1, futureField: { x: [1, 2, 3] } });
  assert.deepEqual(plain(Store.load()), { a: 1, futureField: { x: [1, 2, 3] } });
});

test('an object in the previous release shape loads unchanged', () => {
  const { Store, localStorage } = loadStore();
  localStorage.setItem('falah_v1', JSON.stringify(previous));
  assert.deepEqual(plain(Store.load()), previous);
  Store.save(Store.load());
  assert.deepEqual(plain(Store.load()), previous);
});
