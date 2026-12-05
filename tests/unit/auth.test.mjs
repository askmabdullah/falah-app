import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadAuth } from '../helpers/load.mjs';

const PROD = 'falah-app-eta.vercel.app';

test('Auth.real is false', () => {
  assert.equal(loadAuth(PROD).real, false);
  assert.equal(loadAuth('localhost').real, false);
});

test('production refuses every code', async () => {
  const A = loadAuth(PROD);
  for (const code of ['123456', '000000', '999999', '654321']) assert.equal(await A.verify('email', 'a@example.invalid', code), false, code);
});

for (const host of ['localhost', 'falah-app-git-feature-x.vercel.app', 'falah-abc123.vercel.app']) {
  test(`any 6 digits accepted on ${host}`, async () => {
    const A = loadAuth(host);
    for (const code of ['123456', '000000', '987654', 123456]) assert.equal(await A.verify('phone', '+920000000000', code), true, String(code));
  });
}

test('non-6-digit input is refused everywhere', async () => {
  for (const host of [PROD, 'localhost', 'falah-abc123.vercel.app']) {
    const A = loadAuth(host);
    for (const code of ['', '12345', '1234567', 'abcdef', '12345a', ' 123456', '123 456', '12.456', null, undefined]) {
      assert.equal(await A.verify('email', 'a@example.invalid', code), false, `${host} ${JSON.stringify(code)}`);
    }
  }
});

test('send resolves true', async () => {
  assert.equal(await loadAuth('localhost').send('email', 'a@example.invalid'), true);
});
