// guard-strings: banned characters and words in the deploy set.
import { listDeploySet, isTextFile, readText, finish, repoRoot } from './lib.mjs';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const name = 'strings';
// [label, regex]. The label is what known-leftovers.json calls "text".
const RULES = [
  ['em dash', /—/g], ['&mdash;', /&mdash;/g], ['&#8212;', /&#8212/g],
  ['&#x2014;', /&#x2014/gi], ['\\u2014', /\\u2014/gi], ['\\u{2014}', /\\u\{0*2014\}/gi],
  ['Prototype tools', /Prototype tools/g], ['Sample data', /Sample data/g],
  ['__NOW', /__NOW/g], ['__fx', /__fx/g], ['__NOFX', /__NOFX/g], ['ST.sim', /ST\.sim/g],
  ['That was the onboarding', /That was the onboarding/g],
  ['prototype', /prototype/gi], ['000000', /000000/g], ['ahmed', /ahmed/gi],
];

export function scan() {
  const found = []; // {file, text, count, lines}
  for (const file of listDeploySet()) {
    if (file.startsWith('js/vendor/') || !isTextFile(file)) continue;
    const lines = readText(file).split('\n');
    for (const [label, re] of RULES) {
      let count = 0; const at = [];
      lines.forEach((line, i) => { const n = (line.match(re) || []).length; if (n) { count += n; at.push(i + 1); } });
      if (count) found.push({ file, text: label, count, lines: at });
    }
  }
  return found;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.includes('--print')) { console.log(JSON.stringify(scan().map(({ file, text, count }) => ({ file, text, count })), null, 1)); process.exit(0); }
  const known = JSON.parse(readFileSync(join(repoRoot, 'tools/guards/known-leftovers.json'), 'utf8'));
  const bad = []; const notes = [];
  const seen = new Set();
  for (const f of scan()) {
    const k = known.find((e) => e.file === f.file && e.text === f.text);
    seen.add(f.file + '|' + f.text);
    if (!k) bad.push(`${f.file}:${f.lines.join(',')} "${f.text}" x${f.count} (not a known leftover)`);
    else if (f.count > k.count) bad.push(`${f.file}:${f.lines.join(',')} "${f.text}" x${f.count}, known leftover allows ${k.count}`);
    else if (f.count < k.count) notes.push(`NOTE ${f.file} "${f.text}" now ${f.count}, recorded ${k.count}: leftover removed, a red-lane PR should update known-leftovers.json`);
  }
  for (const k of known) if (!seen.has(k.file + '|' + k.text)) notes.push(`NOTE ${k.file} "${k.text}" no longer present (recorded ${k.count}): a red-lane PR should update known-leftovers.json`);
  finish(name, bad, notes.join('\n') || undefined);
}
