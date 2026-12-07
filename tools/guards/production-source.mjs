// production-source: a PR into production may only come from the branch main of this same repo.
import { readFileSync } from 'node:fs';
import { finish } from './lib.mjs';

const bad = [];
if (process.env.BASE_REF === 'production') {
  if (process.env.HEAD_REF !== 'main') bad.push(`production PR head is "${process.env.HEAD_REF}", must be exactly "main"`);
  let ev = null;
  try {
    ev = JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
  } catch (e) {
    bad.push(`cannot read the GitHub event file (GITHUB_EVENT_PATH="${process.env.GITHUB_EVENT_PATH || ''}"): ${e.message}`);
  }
  if (ev) {
    const headRepo = ev.pull_request && ev.pull_request.head && ev.pull_request.head.repo && ev.pull_request.head.repo.full_name;
    const baseRepo = process.env.GITHUB_REPOSITORY;
    if (!headRepo) bad.push('the PR head repository is missing in the event file (deleted fork?), so the source cannot be verified');
    else if (!baseRepo) bad.push('GITHUB_REPOSITORY is not set, so the PR source cannot be verified');
    else if (headRepo !== baseRepo) bad.push(`production PR comes from another repository "${headRepo}" (base is "${baseRepo}")`);
  }
}
finish('production-source', bad);
