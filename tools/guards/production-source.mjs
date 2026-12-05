// production-source: a PR into production may only come from the branch main of this repo.
import { readFileSync } from 'node:fs';
import { finish } from './lib.mjs';

const bad = [];
if (process.env.BASE_REF === 'production') {
  if (process.env.HEAD_REF !== 'main') bad.push(`production PR head is "${process.env.HEAD_REF}", must be exactly "main"`);
  try { // fork check, from the GitHub event payload when present
    const ev = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
    if (ev.pull_request && ev.pull_request.head.repo.full_name !== ev.pull_request.base.repo.full_name) bad.push('production PR comes from a fork');
  } catch { /* no event file locally */ }
}
finish('production-source', bad);
