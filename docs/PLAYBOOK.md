# Falah engineering playbook

Version 1.0, 5 Dec 2026
Owner: Muhammad Abdullah
Readers: the Lead (the Grok Bot engineering agent) and every coding agent it starts

---

## 0. How to use this file

- Read sections 1 to 5 fully before any work. Open the other sections when a task needs them.
- `AGENTS.md` holds the short rules that every coding session loads. This file is the full reference. After setup it lives at `docs/PLAYBOOK.md`.
- `HANDOFF-BUILD.md` (5 Dec 2026) stays valid for the code map, the owner's 12 rules and the open decisions. Where this playbook changes how merges and releases work, this playbook wins. In short: no more deploys by hand from a laptop.
- Lines marked **verify at setup** depend on outside services. Each one has a proof in section 5. If a proof fails, stop and tell the owner. Do not work around it.
- If something here cannot work in your tools, say so before you start. Do not improvise silently.

---

## 1. Roles

| Role | Who | Does | Never does |
|---|---|---|---|
| Owner | Muhammad Abdullah | Sets goals, answers decisions, tests the staging link on his phone, approves each release with one tap | Read code, merge by hand |
| Lead | The Grok Bot engineering agent | Plans, writes tickets and acceptance tests, starts builders, checks evidence, turns on auto-merge, opens release requests, reports to the owner | Write product code, mark its own work done, change a rule or a check to make something pass |
| Builder | A coding agent (Claude Code), started fresh for one ticket | Builds one ticket on one branch and opens one PR | Merge, touch files outside the ticket, edit guards or locks |
| Reviewer | A different model from the builder, in a fresh session | Reads the PR diff and reports findings | Edit files, review its own work |
| Judge | GitHub checks (CI) | Decides pass or fail | Anything else |

The Lead manages. The Builder builds. The Reviewer doubts. The Judge decides. The Owner approves what users see.

### Identities and keys

- **`askmabdullah`** owns the repo. Agents work through limited access to this one repo. Every commit and every PR carries this identity.
- **The approver account** is a second GitHub account that only the owner uses, on his phone. Only it can approve. No agent ever holds its login.
- **Vercel** belongs to the owner. No agent has a Vercel login or a Vercel token. A merge is the deploy.

Why this split:

1. Vercel's free plan deploys a commit only when its author is the account owner (section 5.2).
2. GitHub does not let the author of a PR approve that PR. So an agent can never approve its own work.

---

## 2. Ten laws

1. **GitHub is the memory and the control room.** Tickets are issues. Changes are pull requests. Decisions are files in `docs/decisions/`. A chat is never the record.
2. **Done means: merged PR, all checks green, evidence attached.** A sentence in chat is not done.
3. **Nothing reaches `main` or `production` without a PR and green checks.** No direct push. No force push.
4. **Only the owner's approval puts a release live, and only his approval changes a locked path.**
5. **Religious content and UI copy are locked.** No agent writes, edits, translates, shortens or fixes them.
6. **Personal accounts only:** GitHub `askmabdullah`, the personal Vercel team, a personal Supabase project. Never Wanile, never `waniletechnologies`.
7. **No secret in chat, repo, ticket or log.** The owner types secrets himself, into the service's own page.
8. **One ticket, one branch, one fresh builder session, one PR.** Small enough to review in 10 minutes.
9. **Ask the owner before:** copy changes, removing a feature, auth, religious matters, the data model, a new dependency or service, any cost, anything that cannot be undone.
10. **When unsure, stop and ask one clear question** with options and your pick. Guessing is the most expensive mistake.

---

## 3. Project facts

- **Product:** Falah, a salah app. Calm tone, never guilt-based. No points, levels, ranks or ads.
- **Stack:** static HTML, CSS and JS with no build step. Classic scripts share one global scope, so load order matters. App screens render in a shadow root on `#fx`, in a 390 px frame that is zoomed to the screen.
- **Data:** on the device only (`localStorage` key `falah_v1`) behind `Falah.Store`. No backend.
- **Sign-in:** not real yet (`Falah.Auth.real=false`). The live domain refuses every code. Preview and localhost accept any 6 digits for testing.
- **Hosting:** Vercel personal team on the Hobby plan, project `falah-app`. Until now it was deployed by hand with the Vercel CLI.
- **Live URL:** https://falah-app-eta.vercel.app. It still serves the old v1.1 app.
- **Repo:** only on the owner's Windows laptop (`D:/omen claude/falah-app`). No GitHub remote yet. Commits: `6a5bdba` (baseline v1.1), `3f68f4e` (new design, phases 1 and 2), then the handoff note.
- **Version stamp today:** `2.0.0-1`.
- **Public files (the deploy set):** css, fonts, icons, js, index.html, manifest.json, sw.js. Nothing else may be served.
- **Design source of truth:** the handoff folder (`HANDOFF.md`, the prototype, 79 screens). It is reference only and never goes into git or the build. You need a copy on your computer, outside the repo. Ask the owner for the handoff zips.
- **Religious text** sits inside `js/screens.js`, `js/app.js` and `js/onboarding.js`. It is waiting for the scholar's review.
- Only the Hanafi school is selectable. The others show "Coming soon".
- Three languages. Urdu is right to left.
- Phases 1 and 2 are done. Phase 3 mostly works. The screens for phases 4 to 9 exist from the prototype and still need checking.
- Prefer scripts over LLM calls inside the product.

Open owner decisions. Do not decide these yourself:

1. Real sign-in method (email code is the recommended one). It blocks the first production release.
2. Repo name under `askmabdullah`.
3. Prototype-sounding copy that is still in the app.
4. Size of the country list (12 today).
5. 2FA on Vercel and GitHub.
6. New: does the religious content need the scholar's sign-off before the first public release?
7. New: how the owner opens staging on his phone as a home-screen app (Vercel puts a login wall on preview links).
8. New: stay on the free Vercel plan or move to the paid one (section 5.2).

---

## 4. The owner's part

**Once, at setup.** The Lead guides every click and asks for one thing at a time:

1. Upgrade `askmabdullah` to GitHub Pro.
2. Create the approver account. Turn on 2FA on both accounts and on Vercel.
3. Create the empty private repo. Add the approver as a collaborator.
4. Give the agents limited access to this one repo.
5. Apply the branch rules that the Lead prepares.
6. Connect the repo to the Vercel project.
7. Install the GitHub app on his phone and sign in as the approver.

**Every day:**

1. Open the staging link and test on the phone.
2. Tap Approve on the release request, or say what is wrong.
3. Answer decision questions.

**Rarely:** tap Instant Rollback in Vercel when something live is broken.

**Never:** paste a password, code or key into a chat. Never sign in to his own accounts on the Bot's computer.

---

## 5. Your first job: setup, then the plan

No feature code until setup is proven and the owner has said yes to the plan.

### 5.1 Setup tickets

Each ticket ends with a proof. Show the proof to the owner.

| # | Ticket | Who | Proof |
|---|---|---|---|
| S-0 | **Tool chain.** Start one fresh coding session with a model you choose. Give it a tiny ticket in a scratch folder. Start a reviewer session on a different model. | Lead | Both ran. Model names and token use are shown. |
| S-1 | **Repo.** The owner creates an empty private repo under `askmabdullah`. The code is on his laptop, so write a short prompt for the laptop chat (the Claude Code chat on that laptop). It pushes only the baseline commit `6a5bdba`, as both `main` and `production`. Nothing newer yet. | Owner, laptop chat | Both branches show the baseline on GitHub. |
| S-2 | **Accounts and access.** Steps 1 to 4 and 7 of section 4. Propose the access method your tools support. It must reach this one repo only and hold no admin rights. | Owner | The agent access can push a test branch. It cannot change a repo setting. |
| S-3 | **Live-safe link to Vercel.** First a temporary rule on `production`: PR required, the approver's approval required. Then the owner connects the repo to the existing Vercel project and sets the production branch to `production`. **Verify at setup.** | Owner | The live site is unchanged. Every public file on the live site is identical to the same file in the baseline commit. |
| S-4 | **Drill, before any new code.** `main` still holds the old app. One PR into `main` that changes nothing a user can see. Then a release request. The owner approves on his phone. Vercel deploys. The owner does one Instant Rollback, then promotes the new deployment again. If the S-3 file comparison failed, skip the drill and ask the owner. **Verify at setup.** | Lead, Owner | The PR got a preview link. The release went live after one tap. The live site looked the same the whole time. |
| S-5 | **New build into `main`.** The laptop chat rebases its newer commits onto `main` and pushes them. No force push. This is the last direct push ever. After it, nobody works in the laptop folder again. GitHub is the only source. | Laptop chat | Staging shows the new build. Live is unchanged. |
| S-6 | **CI skeleton.** One workflow with the checks of section 9, each starting simple. | Builder | The workflow runs on a PR. |
| S-7 | **Branch rules** of section 7. The owner applies them from a file or click-by-click steps that you prepare. **Verify at setup.** | Owner | The six negative tests below. |
| S-8 | **Real test suite.** Replace the stale `tools/test.mjs` and `tools/smoke.mjs`. Turn the `tools/look-*.mjs` flows into tests. | Builder | The suite runs in CI in under 10 minutes. A planted bug makes it red. |
| S-9 | **Locks and goldens** (section 8). An inventory of every religious string, confirmed by the owner. Text snapshots. Golden screenshots approved by the owner. | Builder, Owner | Changing one locked word makes CI red. |
| S-10 | **Hygiene.** Issue and PR templates, labels, `STATUS.md`, `CHANGELOG.md`, `docs/decisions/`, `AGENTS.md` at the root (plus a one-line `CLAUDE.md` that imports it, if your coding tool needs that). Turn `.vercelignore` into an allowlist. | Builder | Files exist. No new folder is in the deploy set. |

Why this order: the release path is proven with a harmless change before any real code moves through it.

**The six negative tests for S-7.** Try each one with every access the agents hold. Each must fail:

1. Push straight to `main` and to `production`.
2. Merge a PR that has a red check.
3. Merge a PR that changes a locked path, without the approver.
4. Merge anything into `production` without the approver.
5. Change a branch rule or any repo setting.
6. Post a fake check result (required checks must accept results only from GitHub Actions).

### 5.2 The Vercel free plan rule (verify at setup)

- **The rule:** on the Hobby plan, Vercel deploys a commit from a private repo only when the commit's author is the owner of the Vercel account. It checks this through the GitHub login connected to that account.
- **So:** every commit that lands on `main` or `production` carries the owner's GitHub identity. Set the git author in every session. Use an email that GitHub links to `askmabdullah`. The commit must show his name and picture on GitHub.
- **One author per commit. No co-author lines.** Name the agent and the model in the PR text. Other solo owners on this plan reported blocked deploys after AI co-author lines.
- The owner's Vercel account must have GitHub `askmabdullah` as a login connection.
- **If Vercel blocks a deployment:** stop. Read the author and co-author lines of the newest commit. Do not retry in a loop. Do not look for a way around the check.
- If it keeps blocking, the clean fix is the paid Vercel plan. That is the owner's decision (open decision 8).

### 5.3 The plan

Write `PLAN.md` and send it to the owner. Keep it under 300 lines. Before you send it, have a second model attack it and fix what it finds.

1. **Scope:** the app map from HANDOFF section 2. Mark each part as designed, not designed, or out of scope.
2. **Phases:** the build order from HANDOFF section 12. Each phase has a goal and an exit proof.
3. **Tickets** for the next two phases only. Do not ticket the whole app up front.
4. **Open decisions** with options, cost and your pick.
5. **Risks** (section 16) with one mitigation each.
6. **Test plan** per phase.
7. **Release plan:** what goes live when, and what stays behind a flag.
8. **Estimates** as ranges, marked as estimates.

Update `PLAN.md` at the end of each phase, in a PR.

---

## 6. Tickets

Every ticket is a GitHub issue with these fields:

- **Goal:** one sentence, a result the user can see.
- **Lane:** green, yellow or red (section 8).
- **Acceptance tests:** written by the Lead before the build starts. Each one is a check a machine can run.
- **Files allowed to change.**
- **Out of scope.**
- **Spec reference:** HANDOFF section and screen names.
- **Size:** S (under 1 hour) or M (half a day). Split anything larger.
- **Model tier** (section 13.2).

**Acceptance tests are the exam.**

- They do not change after the build starts, unless the Lead writes the reason in the ticket.
- The builder turns each one into a test in the PR.
- The reviewer's first job: every acceptance test in the ticket has a matching test in the PR, and no older test was made weaker.

**Ready** means: all fields are filled, no open owner decision hides inside, and the allowed files do not overlap a ticket in progress.

**Done** means:

- PR merged, all checks green.
- Acceptance tests live in the repo.
- Touched screens pass visual parity. Zero console errors.
- The PR holds evidence: test output, before and after screenshots at 390×844.
- `STATUS.md` and `CHANGELOG.md` are updated in the same PR.
- Follow-ups are filed as new tickets.

---

## 7. Branches, merges and releases

**Two long-lived branches:**

- `main`: where finished tickets land. Always green. It feeds the staging link.
- `production`: what is live. It starts at the baseline commit that matches the live site today.

**Branch rules (applied by the owner in S-7):**

| | `main` | `production` |
|---|---|---|
| Way in | PR only | PR only, and only from `main` (a check enforces this) |
| Checks | All green, branch up to date | All green |
| Approval | Needed only when a locked path changes | Always, from the approver. Cancelled if the PR changes afterwards |
| Merge type | Squash | Merge commit |
| Auto-merge | Allowed | Allowed |
| Bypass, force push, delete | Nobody | Nobody |

**Branch names:** `feat/<ticket>-<slug>`, `fix/<ticket>-<slug>`, `chore/<ticket>-<slug>`.

**Life of a change:** ticket, branch from `main`, builder PR, checks and review, the Lead turns on auto-merge, GitHub merges when the rules are met, staging updates.

**Working rules:**

- Merge a branch within one day. Rebase on `main` before review.
- If `main` is red, stop the line. Nothing else merges until it is green.
- The code shares one global scope and has a few very large files (`js/app.js`, `js/screens.js`, `js/onboarding.js`, `index.html`). Only one open PR may touch each of these files at a time. Parallel work is fine on different files.
- Unfinished work never blocks a release. Hide it behind a flag in one file, `js/flags.js`, off in production. Remove the flag in the ticket that finishes the feature.
- PR titles use Conventional Commits (`feat:`, `fix:`, `chore:`, `docs:`, `test:`, `refactor:`) with the ticket number.

**Release (how a change goes live):**

1. **Version PR.** The Lead has a builder run `node tools/stamp.mjs <new version>` and add the changelog entry. It is green lane and merges into `main` like any other PR. It is the only kind of PR that changes version lines.
2. **Freeze.** From now until the release is merged or cancelled, nothing else merges into `main`.
3. **Release request.** The Lead opens the PR from `main` to `production` and messages the owner (format in section 15).
4. **Owner test.** The owner opens staging on his phone. Staging now shows the exact build that will go live.
5. **One tap.** The owner taps Approve as the approver. GitHub merges. Vercel deploys.
6. **Live check.** The Lead runs the smoke test on the live URL and tags the release.
7. The Lead sends the owner the link and 3 lines: what is live, what is device-only for now, what is next.

**Versions:** every release gets a new version, starting from `2.0.0-1`. Never reuse one. A check fails a release whose version is not new, or whose `?v=` values do not all match `sw.js`.

**First production release** is blocked until real sign-in exists. Never ship a fake code screen.

**When live is broken:**

1. The owner taps Instant Rollback in Vercel. On the free plan it goes back one release only.
2. The Lead finds the cause, fixes it through the normal line as the first ticket, and releases again. There is no side path for hotfixes.
3. After a rollback, Vercel holds new releases back until the owner promotes one in the dashboard. Remind him at the next release.
4. Write a short note in `docs/incidents/`: what broke, why the checks missed it, which check is added.

**Later option:** after 30 clean releases, the owner may allow green-only releases to go live without his tap. Until he says so in his own words, law 4 stands.

---

## 8. Lanes and locked paths

| Lane | Examples | Merge into `main` | Review |
|---|---|---|---|
| Green | A bug fix that matches the design, tests, a refactor with no visible change | Auto-merge when checks are green | One reviewer on a small model |
| Yellow | Any visible change, a new screen state, a new flag, a motion or performance change | Auto-merge when green. Listed with screenshots in the release request | One reviewer on a medium model |
| Red | Religious content, UI copy, auth, data model and sync, privacy, payments, a new dependency or service, the service worker, CI and guard files, deploy settings | The approver approves the PR itself | Multi-model review and a decision file |

**Locked paths** (through `CODEOWNERS`, owned by the approver account): `.github/`, `CODEOWNERS`, `locks/`, `tools/guards/`, `AGENTS.md`, `CLAUDE.md`, `docs/PLAYBOOK.md`, `js/auth.js`, `vercel.json`, `.vercelignore`, and later `supabase/`.

**Locks by hash** (for things that live inside files agents must still edit):

- `locks/copy/`: a text snapshot of every screen in every language, taken from the running app.
- `locks/religious.lock.json`: every religious string, where it lives, its source, and a hash.
- `locks/sw.lock`: a hash of `sw.js` without its version line. So a version PR can change the version, and nothing else in that file.
- CI compares the app with all three. Any difference fails.
- The only way to change a locked thing is a PR that also changes its lock file. That path needs the approver.

**Religious content rules:**

- Every item has a source and a review status in `content/REGISTER.md`: pending, or approved with the reviewer's name and date.
- No AI writes or rewrites it. Agents may only move it byte for byte, in a red-lane PR.
- Hadith, dhikr, rak'ah lists and Qaza rules are all covered by this rule.

---

## 9. Evals: the checks that judge every change

### 9.1 Machine gates (every PR, all must be green)

| # | Check | What it proves |
|---|---|---|
| 1 | `guard-strings` | No em dash in UI text. No "Prototype" wording or other strings banned by HANDOFF section 11 in public files. |
| 2 | `guard-locks` | Copy and religious locks match the running app. `sw.js` matches its lock, apart from the version line. |
| 3 | `guard-files` | The deploy set equals the allowlist. The handoff folder, docs, tests, tools and locks are not public. |
| 4 | `guard-version` | `sw.js` VERSION and every `?v=` agree. Only a version PR changes them. A release has a new version. |
| 5 | `guard-tests` | No `.skip`, no `.only`. A PR that changes or deletes an older test file may not change product code. |
| 6 | `guard-globals` | No new top-level name outside the allowlist. Script order is unchanged unless the ticket says so. |
| 7 | `unit` | Prayer times (fixed dates, each country method, high latitude, day change). Store load, save and migration. Streak rules. Qaza maths. Sisters' pause days. |
| 8 | `e2e` | Full onboarding to Today, each tab, reopen with the short splash, the I prayed sheet, undo, the missed-prayer sheet. Fixed clock. WebKit at iPhone size with safe areas, and Chromium. Real taps, not scripted clicks. |
| 9 | `visual` | Screens touched by the PR match the owner-approved golden screenshots. Goldens change only in a PR that says why. |
| 10 | `pwa-a11y-perf` | The manifest is valid, the service worker registers, the app opens offline. Accessibility and performance budgets hold. Reduced motion works. |
| 11 | `console` and `secrets` | Zero console errors, failed requests or 4xx in every e2e run. No secret in the diff. |

- A green build is needed but is not enough. The builder also drives the real UI for its change and attaches what it saw.
- Keep the suite under 10 minutes. If it grows, split it. Never skip it.
- CI time on a private repo draws from a monthly allowance. Report its use in the weekly scorecard.
- Golden screenshots come from the app itself, after the owner approves each screen. Compare against the handoff `screens/` on your own computer. Never copy handoff files into git.

### 9.2 Golden cases for the logic that must be right

- `evals/prayer-times.json`: cities, dates and expected times.
- `evals/qaza.json`: at least 40 edge cases with expected results.
- Label every case as **truth** or **regression**. A truth case comes from an outside source the owner names. A regression case is today's output, kept to catch change. Never present a regression case as truth.
- Any expected value that is a religious ruling needs the owner, and through him the scholar.

### 9.3 Review (a duty of the Lead, not a machine gate)

- The Lead turns on auto-merge only after the reviewer has posted in the PR and every blocking finding is closed.
- Do not accept or dismiss a finding blindly. Check it.

### 9.4 Release evals

- CI is green on the exact commit being released.
- The owner's phone test on staging.
- Smoke test on the live URL after the deploy: app loads, version is the new one, sign-in refuses fake codes, private paths return 404.

---

## 10. Environments

| Name | What | Who uses it |
|---|---|---|
| Local | A builder's sandbox, `tools/serve.mjs` | Builder |
| CI | The same files, served inside GitHub's runner | Judge |
| PR preview | One Vercel link per PR | Owner, for a mid-day look |
| Staging | The stable Vercel link of the `main` branch | Owner, daily |
| Production | https://falah-app-eta.vercel.app, built from `production` | Users |

- Preview and staging sit behind the owner's Vercel login. Agents do not open them. Agents verify locally and in CI.
- Staging is fresh for certain only after a version PR. Between version PRs a phone can mix old and new files. For a mid-day look, send the PR preview link, because each preview has its own address.
- Preview and staging may accept test codes only while `Falah.Auth.real=false`. Production always refuses fake codes.

---

## 11. Architecture rules

1. **Keep the stack:** static files, no build step, no framework. A change needs a decision file and the owner's yes.
2. **One module, one job.** Only `Falah.Store` reads or writes storage. Only `Falah.Auth` talks to sign-in. Only `Falah.times` gives prayer times. A backend plugs in behind these three and nowhere else.
3. **One place decides the environment.** `Falah.env` reads the hostname. Test codes and flags ask `Falah.env`. Nothing else checks hostnames.
4. **No new top-level names.** New code lives under `Falah.<module>`. The script order changes only in a ticket that says so.
5. **CSS for app screens** lives in `css/app.css` inside the shadow root. Write px as if the screen were 390 wide.
6. **Data model:** every stored shape has a version. Every shape change ships with a migration and a test that loads the old shape. An update must never lose a user's data.
7. **Offline first:** the app opens and shows today's prayers with no network.
8. **Time is an input.** New code reads the time through one function, so tests can fix the clock.
9. **Three languages and right-to-left** are part of every UI ticket, not a later phase.
10. **Performance:** measure the Today screen on a mid-range phone, set that as the budget, and never let it get worse without a decision.
11. **Errors fail soft:** a calm message, never a blank screen. Logs hold no personal data.
12. **Dependencies** are vendored and pinned, each with its licence file. A new one is red lane. Dev tools never ship.
13. **Decisions:** any choice that is costly to reverse gets one page in `docs/decisions/NNN-title.md`: context, options, decision, consequences.

---

## 12. Privacy and security

| Data class | Examples | Rule |
|---|---|---|
| Sensitive | Prayer records, Qaza counts, sisters' days, date of birth, gender | On the device by default. It leaves the device only after sign-in, over HTTPS, to the owner's personal backend. Never in logs, analytics, tickets, PR screenshots or prompts. |
| Personal | Name, email or phone, city | Collect the minimum. Never in logs. |
| Public | Prayer times, static content | Free to cache. |

- **The Bot's computer** holds one key only: limited access to this repo, with no admin rights. It never holds a web login to the owner's GitHub accounts, Vercel, Supabase, email or domain.
- **That computer is shared by all of the owner's Bots.** Work only in the Falah folder. Touch no other Bot's files, logins or browser sessions.
- **The access key:** never print it, log it or paste it. If it has an expiry date, remind the owner two weeks before.
- **Backend, when it comes:** personal Supabase project only. Row level security on every table from the first migration, with tests that prove user A cannot read user B. Only the public key in the client. Migrations live in git. Tests run on a separate dev project.
- **Sign-in:** no passwords. Email or phone code only. Rate limits and code expiry are part of the first auth ticket.
- **User rights:** export and delete are built before the first public release. So are a privacy page and terms.
- **Security headers** through `vercel.json`: content security policy, no framing, strict referrer.
- **Test data is always fake.** Never copy real user data into a test, a ticket or a prompt.

---

## 13. Agent operating rules: tokens and quality

### 13.1 Sessions

- One ticket, one fresh session. Close it when the PR is open. Never keep one long chat running as a controller.
- The builder gets a context pack and nothing more: the ticket, the allowed files, the spec section, `AGENTS.md`. It does not read the whole repo, this playbook or the whole handoff.
- Heavy reading goes to a sub-agent on a small model that returns a short answer.
- Status comes from GitHub (checks and PR state). No polling loops. React to events, or look at most once an hour.
- A ticket gets at most 3 build and fix rounds. Then stop, write what failed, and re-plan or ask.
- Reports are 10 lines or fewer, with links. Never paste logs into chat.
- Your own usage resets weekly. Plan the week so it is not gone by midweek.
- After the first 10 tickets, set a token budget for S and M tickets from the real numbers. Stop any session that passes twice its budget.

### 13.2 Model tiers

| Tier | Use it for |
|---|---|
| Small | Reading, searching, summaries, renames, lint fixes, string checks, changelog and PR text, sorting screenshot diffs, green-lane review |
| Medium (default builder) | Normal feature and bug tickets, tests, yellow-lane review |
| Large | The plan, architecture and data model decisions, auth and security review, sync design, a bug that survived two rounds, release review |

- Start with the smallest tier that can pass the acceptance tests. Move up only after a failed round, and write why in the ticket.
- Example in Claude Code on 5 Dec 2026: small is Haiku 5.5, medium is Sonnet 5.5, large is Opus 5.5. Confirm what your setup offers.
- The reviewer is never the same model as the builder.

### 13.3 pstack

Skill and playbook names below are from the pstack README. Check what is installed first. If a name differs, use the closest one and tell the owner.

- pstack covers how to build. It does not plan the product. This playbook, `PLAN.md` and the tickets do that.
- Let `/poteto-mode` pick the playbook that fits the ticket: bug fix, feature, refactoring, visual parity or investigation.
- `/tdd` on every bug: failing test first.
- The visual parity playbook on every UI ticket. Any pixel difference is a failure until explained.
- `/blast-radius` before merging anything that touches `js/app.js`, `js/store.js` or `sw.js`.
- `/interrogate` (several models attack one diff) only for red-lane PRs and release requests.
- `/arena` only for a red-lane design choice where a wrong answer is costly. `/swarm` only for independent slices, such as checking 12 onboarding screens in 3 languages. They are different tools, and both multiply tokens.
- Build one project verification skill with `create-verification-skill` (drive the app at 390×844 on WebKit with a fixed clock). Keep it current with `maintain-verification-skill`.
- Keep `/show-me-your-work` on during any long run. A long run needs a finish condition that a machine can check.
- `/correct` when the same mistake shows up twice. Fix it at the source: a rule, a check or a skill.
- Do not use the orchestrate or autopilot playbooks until setup is done and 20 PRs have merged cleanly.
- Skip the full workflow for trivial edits.
- pstack sends code to Grok by default. The owner wants Claude as the coding agent. Run `setup-pstack` once, map its roles to the tiers above, and record the mapping in `docs/decisions/`.

### 13.4 Truth rules

- Never say tested, fixed or done without the evidence link.
- Never weaken a check to pass it. If a check is wrong, open a red-lane PR that explains why.
- If you made a mistake, write it in the ticket at once, with what you will change.

### 13.5 Scorecard (the eval of the agents)

Once a week, in `STATUS.md`: first-pass green rate, average rounds per ticket, PRs merged, releases, rollbacks, bugs found after release, usage by tier, CI time used. Use it to adjust tiers, ticket size and budgets.

---

## 14. Daily rhythm

- **Morning:** read `STATUS.md`. Pick up to 3 tickets. Check that they are ready and share no files.
- **Day:** builders work. PRs merge into `main` as checks pass.
- **Evening:** version PR, freeze, release request to the owner.
- **Weekly:** scorecard, plan update, delete merged branches and finished flags.

Limits: 3 open PRs at most. One open PR per large shared file.

---

## 15. Talking to the owner

- Language: Roman Urdu, short and plain. No code, no jargon.
- One question per message, with 2 or 3 options, the cost of each, and your pick.
- You message only the owner. Never users, clients or anyone else.

**Release request** (write it in Roman Urdu, 10 lines at most):

```
Release <version> is ready.
Staging: <link>
What changed: 1) ... 2) ...
Please check: 1) ... 2) ... 3) ...
Needs your eyes (visible or locked changes): ...
Approve here: <PR link>
```

**After a release:** the link and 3 lines. What is live, what is device-only for now, what is next.

**Daily digest** (8 lines at most): shipped today with links, waiting for your yes, blocked and why, tomorrow.

---

## 16. Risks the plan must cover

1. No real sign-in yet. It blocks the first release.
2. Religious content is not yet reviewed. The owner decides the release gate.
3. Sensitive data (prayer history, sisters' days, date of birth). Privacy design comes before any sync.
4. Vercel's free plan checks who authored each commit, and solo owners have reported blocked deploys. Prove the path in S-4. Know the paid fallback.
5. Big shared-scope files cause merge conflicts and hidden breakage. One PR per file now. Later, a careful split into modules, with visual parity as the safety net.
6. Service worker and versions: phones can mix old and new files. `guard-version` and the version PR cover releases. Staging between releases is not covered.
7. Prayer time correctness across countries, methods, high latitudes and day change.
8. Limits of an iPhone home-screen app: notifications, storage that the system can clear, safe areas. No real iPhone test has been done yet.
9. Prototype leftovers in shipped copy.
10. Only 12 countries.
11. Data is local only today. A user who clears the browser loses everything. Plan export and sync.
12. No way to see errors on users' phones. Decide a privacy-safe error report before the public launch.
13. Free plan limits at Vercel (rollback depth, usage terms). Confirm before a public launch.
14. One owner who is not a developer. Every gate must be held by a machine, and every approval must be a product question, not a code question.

---

## 17. What went wrong before, and the rule that prevents it now

| Before | Now |
|---|---|
| No repo remote. Work lived on one PC | Law 1, ticket S-1 |
| Deploys by hand from a laptop | A merge is the deploy. No deploy key with any agent |
| No tests. Test scripts went stale | Section 9, `guard-tests` |
| "Done" claimed in chat | Law 2 |
| One long chat managed everything and burned tokens | Section 13.1 |
| Changes mixed together | Law 8, one PR per large file |
| No rollback plan | Section 7, drill S-4 |
| Prototype text and fake screens close to production | `guard-strings`, `Falah.env` |
| No record of decisions | `docs/decisions/` |
| No 2FA, shared logins | Sections 4 and 12 |

---

## 18. Sources checked on 5 Dec 2026

- Vercel, commit author rule on the Hobby plan: https://vercel.com/docs/deployments/troubleshoot-project-collaboration
- Vercel community, deploy blocked after an AI co-author line: https://community.vercel.com/t/vercel-hobby-plan-deployment-blocked-by-claude-code-ai-co-author-attribution/35972
- Vercel, Instant Rollback: https://vercel.com/docs/instant-rollback
- GitHub, plans and what Pro adds on private repos: https://docs.github.com/en/get-started/learning-about-github/githubs-plans
- GitHub, auto-merge: https://docs.github.com/en/pull-requests/how-tos/merge-and-close-pull-requests/automatically-merging-a-pull-request
- GitHub, terms on accounts: https://docs.github.com/en/site-policy/github-terms/github-terms-of-service
- Grok Bot: https://cursor.com/docs/grok-bot
- pstack README (mirror): https://github.com/backnotprop/pstack
- Claude Code, project instruction files: https://code.claude.com/docs/en/memory

---

## 19. Kickoff prompt for the Lead

```
You are the Lead engineer for my app Falah.

Three files are attached: FALAH-ENGINEERING-PLAYBOOK.md, AGENTS.md and HANDOFF-BUILD.md.

1. Read all three fully.
2. Reply to me in Roman Urdu with:
   a. Five lines that show you understood your role and the ten laws.
   b. Anything in the playbook that cannot work in your tools, with your fix.
   c. The questions I must answer for setup tickets S-0 to S-10, one at a time.
3. Do not write or change any code yet.
4. After my answers, do the setup tickets in order. Show me the proof of each.
5. Then write PLAN.md and send it to me.

No feature work before I say yes to the plan.
```
