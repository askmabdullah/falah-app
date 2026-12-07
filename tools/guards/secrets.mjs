// console-and-secrets (secrets half): scan tracked text files. Never prints the matched text.
import { readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { gitTracked, repoRoot, finish } from './lib.mjs';

const PATTERNS = [
  ['private key block', /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
  ['GitHub classic token', /ghp_[A-Za-z0-9]{30,}/], ['GitHub fine-grained token', /github_pat_[A-Za-z0-9_]{30,}/],
  ['GitHub token (gho/ghs/ghu)', /gh[osu]_[A-Za-z0-9]{30,}/], ['sk- API key', /sk-[A-Za-z0-9]{20,}/],
  ['AWS access key id', /AKIA[0-9A-Z]{16}/], ['Slack token', /xox[abprs]-[A-Za-z0-9-]{10,}/],
  ['JWT-like token', /eyJ[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{15,}\.[A-Za-z0-9_-]{10,}/],
  ['Supabase service key', new RegExp('service' + '_role')], // pattern is built in two parts so this file does not match itself
];
const bad = [];
for (const p of gitTracked()) {
  const b = basename(p);
  if ((b === '.env' || b.startsWith('.env.')) && b !== '.env.example') bad.push(`${p}: env file is tracked`);
  if (/\.(pem|key)$/i.test(b)) bad.push(`${p}: key file is tracked`);
  if (p.startsWith('js/vendor/')) continue;
  const buf = readFileSync(join(repoRoot, p));
  if (buf.includes(0)) continue;
  buf.toString('utf8').split('\n').forEach((line, i) => {
    for (const [label, re] of PATTERNS) if (re.test(line)) bad.push(`${p}:${i + 1}: looks like a ${label}`);
  });
}
console.log('console half: runs in Playwright (tests/pwa/console.spec.mjs, CI job console-and-secrets)');
finish('secrets', bad);
