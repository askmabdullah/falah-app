// guard-tests: no skipped or focused tests, and no weakened tests next to product changes.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { git, gitLines, gitTracked, isDeployPath, repoRoot, finish } from './lib.mjs';

// xit( and xdescribe( must be whole words, so process.exit( is not a hit.
const BANNED = [/\.skip\(/, /\.only\(/, /\.fixme\(/, /\.todo\(/, /describe\.only/, /test\.describe\.only/, /(^|[^\w.])xit\(/, /(^|[^\w.])xdescribe\(/, /describe\.skip/, /test\.skip/, /it\.skip/];
const isTest = (p) => !p.includes('node_modules/') && (p.startsWith('tests/') || /\.(test|spec)\.mjs$/.test(p) || /\.spec\.js$/.test(p) || p === 'tools/test.mjs' || p === 'tools/smoke.mjs');

const bad = [];
for (const p of gitTracked().filter(isTest)) {
  readFileSync(join(repoRoot, p), 'utf8').split('\n').forEach((line, i) => {
    for (const b of BANNED) if (b.test(line)) bad.push(`${p}:${i + 1} contains a skipped or focused test (${b.source})`);
  });
}

const base = process.env.BASE_SHA;
if (base) {
  // --name-status gives "M\tpath", "D\tpath", "A\tpath", "R100\told\tnew", "T\tpath"
  const rows = gitLines(['diff', '--name-status', `${base}...HEAD`]).map((l) => l.split('\t'));
  // Renamed (R) and type-changed (T) test files count as modified. For a rename both paths are checked.
  const weakened = rows.filter(([s]) => /^[MDRT]/.test(s)).flatMap(([s, ...ps]) => (s[0] === 'R' ? ps.slice(0, 1) : ps)).filter(isTest);
  const product = rows.flatMap(([, ...ps]) => ps).filter(isDeployPath);
  if (weakened.length && product.length) bad.push(`test files modified or deleted (${weakened.join(', ')}) in the same diff as product files (${product.join(', ')})`);
}
finish('tests', bad);
