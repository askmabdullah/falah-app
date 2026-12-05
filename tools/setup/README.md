# tools/setup

## verify-live.mjs

Checks a deployed URL. Node built-ins only, no browser.

```
node tools/setup/verify-live.mjs <baseUrl> [--baseline <commit>] [--no-baseline] [--expect-version <v>]
```

S-3 proof (production only; preview links sit behind the Vercel login and are reported as protected):

```
node tools/setup/verify-live.mjs https://falah-app-eta.vercel.app
```

Steps:

1. **Baseline files** (skipped with `--no-baseline`). Takes the baseline commit (default `6a5bdba`), drops every path the baseline `.vercelignore` excludes, fetches each remaining file plus `/`, and compares the sha256 with `git show <commit>:<path>`. Proves the live site serves exactly the baseline. Paths that step 2 requires to be 404 (such as `.gitignore`) are left out here. Statuses: same, different, missing, error.
2. **Private paths** (always). 22 internal paths (tools, locks, docs, CI, `.git`, handoff and so on) must answer 404. A 200 with the app index (SPA fallback), a redirect or any other status fails. Proves nothing private is public (PLAYBOOK 9.4, 5.1 S-3).
3. **Smoke** (only with `--expect-version`). `/sw.js` has `var VERSION = '<v>';`, `/index.html` has at least 12 `?v=` values and all equal `<v>`, `/manifest.json` is JSON named Falah, and each manifest icon answers 200 with an image type. Use after a release.

Each request has a 10 s timeout. Exit 0 when everything passes, 1 on any failure.

Note: `tools/serve.mjs` is a local server and does not block `docs/`, `locks/`, `*.md`, `.github/` and similar, so step 2 against a local server of the full tree reports those as exposed. That is expected. The real block is the production `.vercelignore`.

## verify-live.selftest.mjs

```
node tools/setup/verify-live.selftest.mjs
```

Extracts the baseline deploy set to a temp dir, serves it with the repo's `serve.mjs`, and asserts: (A) all steps pass, (B) mutating a served file makes step 1 exit 1, (C) a serve-everything `node:http` server fails step 2. Prints the result tables.
