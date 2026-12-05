// Shared helpers for the CI guards. Node 22 built-ins only.
import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, relative, dirname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

// DEPLOY SET: the only files that may be served. Defined here, in one place.
export const DEPLOY_FILES = ['index.html', 'manifest.json', 'sw.js'];
export const DEPLOY_DIRS = ['css', 'fonts', 'icons', 'js'];
const TEXT_EXT = new Set(['.html', '.css', '.js', '.mjs', '.json', '.svg', '.txt', '.md', '.webmanifest']);

export function isDeployPath(p) {
  p = p.split(sep).join('/');
  return DEPLOY_FILES.includes(p) || DEPLOY_DIRS.some((d) => p.startsWith(d + '/'));
}

function walk(dir, out) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(relative(repoRoot, full).split(sep).join('/'));
  }
}

// Every file on disk that belongs to the deploy set, sorted, with forward slashes.
export function listDeploySet() {
  const out = DEPLOY_FILES.filter((f) => existsSync(join(repoRoot, f)));
  for (const d of DEPLOY_DIRS) if (existsSync(join(repoRoot, d))) walk(join(repoRoot, d), out);
  return out.sort();
}

export function isTextFile(path) {
  const dot = path.lastIndexOf('.');
  if (dot < 0 || !TEXT_EXT.has(path.slice(dot).toLowerCase())) return false;
  return !readFileSync(join(repoRoot, path)).includes(0);
}

export function readText(path) {
  return readFileSync(join(repoRoot, path), 'utf8').replace(/\r\n/g, '\n');
}

export function git(args, opts = {}) {
  return execFileSync('git', args, { cwd: opts.cwd || repoRoot, encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'pipe'] });
}

export function gitLines(args, opts) {
  return git(args, opts).split('\n').filter(Boolean);
}

export function gitTracked() {
  return gitLines(['ls-files']);
}

// Print every violation, exit 1.
export function fail(name, violations) {
  console.error(`FAIL ${name}: ${violations.length} problem(s)`);
  for (const v of violations) console.error('  - ' + v);
  process.exit(1);
}

export function ok(name, note) {
  if (note) console.log(note);
  console.log(`OK ${name}`);
}

// Finish a guard: fail with the list, or print OK.
export function finish(name, violations, note) {
  if (violations.length) fail(name, violations);
  ok(name, note);
}

// The version lines the guards care about.
export const VERSION_LINE = /^var VERSION = '[^']*';$/m;
export function swVersion() {
  const m = readText('sw.js').match(/^var VERSION = '([^']*)';$/m);
  return m ? m[1] : null;
}
