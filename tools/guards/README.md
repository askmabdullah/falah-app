# CI guards

Plain Node 22 scripts, no install. Run from the repo root: `node tools/guards/<name>.mjs`.
Each prints `OK <name>` and exits 0, or lists every problem and exits 1.

| Script | CI job | Checks |
| --- | --- | --- |
| strings.mjs | guard-strings | banned characters and words in the deploy set; known leftovers in known-leftovers.json |
| locks.mjs | guard-locks | sw.js (without the VERSION line) matches locks/sw.lock |
| files.mjs | guard-files | what Vercel would serve equals the deploy set; no handoff files tracked |
| version.mjs | guard-version | version lines agree; only a `chore(version): ` PR changes them |
| tests.mjs | guard-tests | no skipped or focused tests; tests not weakened beside product changes |
| globals.mjs | guard-globals | top-level names and script order match globals.allow.json (`--write` regenerates it) |
| authors.mjs | guard-authors | one personal author, no co-author or session lines |
| secrets.mjs | console-and-secrets | no secrets or key files in tracked files |
| pr-title.mjs | pr-title | Conventional Commits title |
| production-source.mjs | production-source | PRs into production come from main |

`lib.mjs` holds the shared helpers and the deploy set. `selftest.mjs` plants bugs in a temp copy and checks each guard.
PR context comes from env: `BASE_SHA`, `BASE_REF`, `HEAD_REF`, `HEAD_SHA`, `PR_TITLE`.

## Why a PR author cannot weaken the guards

The guard scripts, their data files (`known-leftovers.json`, `globals.allow.json`), `locks/` and `.github/` are locked paths. CODEOWNERS makes the approver the owner of them (ticket S-10), so any change to them needs the approver's approval and a decision file.
