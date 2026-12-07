// Loads the real product scripts, unchanged, into a node:vm context. No jsdom.
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, dirname } from 'node:path';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..');

function run(ctx, file) {
  vm.runInContext(readFileSync(join(root, file), 'utf8'), ctx, { filename: file });
}

function makeContext(extra = {}) {
  const ctx = vm.createContext({ ...extra });
  ctx.window = ctx; // window is the context global
  ctx.self = ctx;
  return ctx;
}

/** In-memory localStorage stub. opts.failSet makes setItem throw. */
export function makeStorage(opts = {}) {
  const m = new Map();
  return {
    _map: m,
    getItem: (k) => (m.has(k) ? m.get(k) : null),
    setItem(k, v) { if (opts.failSet) throw new Error('quota'); m.set(k, String(v)); },
    removeItem: (k) => { m.delete(k); },
    clear: () => m.clear(),
  };
}

/** adhan UMD, then js/times.js. Returns the context; Falah.times is on ctx.Falah. */
export function loadTimes() {
  const ctx = makeContext();
  run(ctx, 'js/vendor/adhan-4.4.3.umd.min.js');
  // The UMD sets globalThis.adhan when `this`/globalThis is the global; make sure it is a global.
  if (!ctx.adhan) throw new Error('adhan did not become a global');
  run(ctx, 'js/times.js');
  return ctx;
}

/** js/store.js with a localStorage stub. */
export function loadStore(opts = {}) {
  const localStorage = makeStorage(opts);
  const ctx = makeContext({ localStorage });
  run(ctx, 'js/store.js');
  return { ctx, localStorage, Store: ctx.Falah.Store };
}

/** js/auth.js with a fake location.hostname. */
export function loadAuth(hostname) {
  const ctx = makeContext({ location: { hostname } });
  run(ctx, 'js/auth.js');
  return ctx.Falah.Auth;
}

/** Objects made inside the vm have another realm's prototypes; strict deepEqual needs plain ones. */
export const plain = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
