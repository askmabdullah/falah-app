# Falah: PLAN.md

Version 0.4 (after two attack rounds by a second model; v0.4 adds P3-13 and the final setup status), 6 Dec 2026, early morning Asia/Karachi. Owner: Muhammad Abdullah. Written by the Lead (Grok Bot). Structure follows PLAYBOOK 5.3. Times are Asia/Karachi. Every estimate is marked (est.). Things not yet proven are marked UNVERIFIED.

## Khulasa (Roman Urdu)
1. Phase 1 aur 2 (foundation, splash, onboarding, Today) laptop par bane hue hain. Ab unhe GitHub par, CI aur tests ke saath pakka karenge.
2. Setup (CI, guards, tests, locks) meri computer par bana hai, abhi GitHub par nahi gaya aur wahan chala nahi (isliye kuch cheezein UNVERIFIED hain). Aap ke hisse ke kaam: approver account, key, Vercel link, branch rules. Har kaam ek ek karke guide hoga.
3. Pehla live release tab tak band hai jab tak asli sign-in, export/delete, privacy page, terms aur Mufti Asad ki review nahi hote. Fake code screen kabhi live nahi jayegi.
4. Deeni content aur UI copy par koi agent kuch nahi likhta. Naya wording (teeno zubanon mein) aap dete hain (decision 12).
5. Agle do phases: Phase 3 (onboarding aur sign-in pakka) aur Phase 4 (History aur Streak).
6. Aap se 18 faislay chahiye (section 4). Sab se pehla: sign-in ka tareeqa.

## 1. Scope (app map, HANDOFF section 2)
Built = ported from the prototype and checked in a browser. Exists = renders from the prototype, not yet checked against `screens/`. Not designed = HANDOFF 2 lists it; the prototype shows a toast and we keep that toast. Out = not part of this build.

| Area | Screens | Status |
|---|---|---|
| Launch | Splash (colour wave, short splash on every open) | Built, locked as is |
| Onboarding | Welcome and language, 11 steps (name to code), sign in | English walked end to end on the laptop. Roman Urdu, Urdu RTL, school step and sign-in path: not yet checked. Real sign-in missing |
| Today | All hero states, chips, I prayed and missed sheets, first-day rule, hadith and dhikr cards, Undo | Built. Sisters' Today (pause day): not checked |
| History | Month calendar, day sheet (tap a prayer to mark or clear it) | Exists |
| Streak | Streak tab, custom streaks, sky, milestones, week grid, add a streak | Exists. Not designed: the Jamaat streak "From your prayers" rule and the weekly tip card (HANDOFF 5.5; we leave both out) |
| Masjid | Empty, find, jamaat times, my masjid | Exists. A second masjid: Not designed |
| Circle | Start or join, name, join with a code, invite, circle, nudge, settings | UI exists. Join, nudges and cheers need a backend: Out |
| More | More, settings, back up, Qibla, dhikr, tasbih, free count | Exists. The Back up prototype note must not ship (HANDOFF 11) |
| Qaza | Start, calculator (3 steps), level sheet, result, hand edit, plan, home | Exists |
| Sisters | My days, pause sheet, Today on pause, neutral days | Exists |
| Not designed (toast stays) | Profile, Customise home, About Falah, Saved, Quran, Install help, Place, Method, Fine-tune, Made for, Language, Alerts, Account, Lock this app, Directions | Not designed |
| Out | Data sync and server-side data (only sign-in accounts are built), other schools than Hanafi, countries beyond today's 12 (decision 4) | Out |

Today all data is on the device (`localStorage` key `falah_v1`, behind `Falah.Store`). `Falah.Auth.real=false`.
Notifications: the Reminders step (HANDOFF 5.2 step 8, 6.10) is designed, but real push is not built. See decision 15.

## 2. Phases (HANDOFF section 12 order) and exit proofs
| # | Phase | Goal | Exit proof |
|---|---|---|---|
| 0 | Setup S-0..S-10 | The release line works before real code moves | The proofs in section 7; drill S-4 passed; six negative tests refused |
| 1 | Foundation | Fonts, shell, PWA, splash, safe areas | Built on the laptop. Exit: guards green, Chromium and WebKit e2e green, owner approved goldens |
| 2 | Today | Times, states, sheets, first day | Built on the laptop. Exit: Today e2e, time unit tests, owner phone test |
| 3 | Onboarding and sign up or in | 12 steps in 3 languages with RTL, school step, sign-in, first release | Each step checked in 3 languages against `screens/`; real sign-in works; production refuses fake codes (live smoke); export, delete, privacy page and terms exist; no item in `content/REGISTER.md` is pending (if decision 6a) |
| 4 | History and Streak | Calendar, day sheet, streak, custom streaks, sky, milestones, week grid | Each state matches `screens/` 023-026, 051 and the sisters' streak 066 (the 049, 050 and 052 shots hold sample data: used only to compare); streak tests; migration test |
| 5 | Masjid | Add, times, my masjid, leave time | e2e per flow |
| 6 | More, settings, Qibla, dhikr, tasbih, free count | Pages work; Back up note removed | e2e; copy lock updated by the approver PR |
| 7 | Qaza | Calculator, result, plan, home | Golden maths (regression until decision 13); the scholar reviews every ruling |
| 8 | Sisters | My days, pause, neutral days | Pause tests; three languages and RTL |
| 9 | Circle | UI complete; online parts wait | UI states only |
| 10 | Polish | Motion, reduced motion, accessibility, offline, Lighthouse | Real budgets; dead `ST.sample` branches removed |

Only phases 3 and 4 are ticketed. Phases 5 to 10 get tickets when the one before is live.

## 3. Tickets for the next two phases
Fields as PLAYBOOK 6. Lane G, Y, R = green, yellow, red. Size S under 1 hour, M half a day. Tier = small, medium, large model. Acceptance tests are fixed before the build starts. Every ticket also needs: STATUS.md and CHANGELOG.md updated, zero console errors, 390x844 before and after screenshots, three languages checked. Goldens come from the app after the owner approves them; the handoff `screens/` are only compared on the Lead's computer. One ticket, one PR. Builders never edit `locks/`, `vercel.json`, `tools/guards/` or `.github/` (AGENTS rule 4): those edits are made by the Lead in a red-lane PR that the approver approves; a ticket that needs one lists it as "Lead PR".

### Phase 3: onboarding and sign up or in
Order for the tickets that touch `index.html`, `js/app.js` or `js/onboarding.js` (one open PR per file): P3-9, then P3-6, P3-12, P3-13, P3-8a, 8b, 8c, 8d, then P3-10. Tickets on other files run in parallel.
| ID | Goal | Spec | Lane, size, tier | Files allowed | Acceptance tests | Out of scope |
|---|---|---|---|---|---|---|
| P3-1 | Roman Urdu and Urdu onboarding match the design | HANDOFF 5.2, 003-016 | Y, M, medium | css/onboarding.css, tests/e2e/i18n-onboarding.spec.mjs | Per step and language: right-to-left only for Urdu; no horizontal overflow at 390; goldens match after the owner approves them. If a fix needs HTML or JS the builder stops | Copy, translation |
| P3-2 | School step: only Hanafi selectable | HANDOFF 5.2 step 6, 010 | G, S, small | tests/e2e/school.spec.mjs | One selectable school; a real tap on another nudges back to Hanafi; stored `fiqh` stays Hanafi | New schools |
| P3-3 | Returning user sign-in path works; wrong codes refused | HANDOFF 5.2 "Sign in" | G, M, medium | tests/e2e/signin.spec.mjs | Host stubbed to a preview host: path reaches the code step; a 5-digit and a wrong 6-digit code are refused; on the production host every code is refused. What happens on a new device: decision 10 | Real auth |
| P3-4 | WebKit and safe areas proven in CI | HANDOFF 3.4, 8 | G, S, small | tests/e2e/safe-area.spec.mjs, playwright.config.mjs | e2e green on `webkit`; with insets 47 and 34 emulated the nav and bars clear the inset (emulation; a real iPhone test by the owner is separate) | Real iPhone |
| P3-5 | Installable and offline proof over https | HANDOFF 12 "Done" | G, S, small | tests/pwa/*.spec.mjs, playwright.config.mjs | In CI over a local https server: the SW registers from `boot.js`, offline reload shows the app, manifest valid | Push |
| P3-6 | Flag file and the first-release screen set | PLAYBOOK 7, decision 11 | Y, M, medium | js/flags.js (new, loaded after `store.js` and before `screens.js`: this ticket changes the script order), index.html, js/app.js, Lead PR for `tools/guards/globals.allow.json` | Blocked by decision 11. Flags default off in production; a test proves a flag off removes its tab and every pointer to it | Removing a feature without the owner |
| P3-7a | Security headers: `vercel.json` with CSP, no framing, strict referrer | PLAYBOOK 12 | R, S, large | Lead PR: vercel.json, .vercelignore | `.vercelignore` still lets Vercel read `vercel.json` and `/vercel.json` answers 404 live; the app runs with the CSP, zero console errors | Auth host (added in P3-7c) |
| P3-7b | Auth backend on a personal dev Supabase project | HANDOFF-BUILD 6.1, PLAYBOOK 12 | R, M, large | supabase/** (Lead PR), docs/decisions | Blocked by decisions 1, 9 and S-11 (owner click guides). The Bot holds no Supabase login: the owner pastes the migration SQL in Supabase's own page. RLS tests only for tables that exist | Wiring the client |
| P3-7c | Wire `Falah.Auth` (email code), rate limit, expiry, `real=true` | HANDOFF 5.2 steps 10-11 | R, M, large | js/auth.js (Lead PR: it is a locked path), vercel.json (Lead PR, CSP gets the auth host), tests/unit/auth.test.mjs | Blocked by P3-7a, 7b and decision 12 (wording). Wrong or expired code refused; rate limit hit; production smoke refuses fake codes | Syncing data |
| P3-8a..d | Export, delete my data, privacy page, terms: one ticket each | PLAYBOOK 12 | R, S or M, large | Exact files fixed when decision 19 is made | Blocked by decisions 12 and 19 (no design exists; HANDOFF 2 says do not design). 8a: export file round-trips through `Falah.Store`. 8b: delete clears `falah_v1` and asks twice. 8c, 8d: page reachable from the place the owner chooses, wording byte-equal to the owner's text | Server data |
| P3-9 | Prototype-sounding copy | HANDOFF-BUILD 6.3 | R, S, small | js/onboarding.js, js/app.js; Lead PR for locks/copy | Blocked by decision 3. Strings that render: `T.locno`, `T.locfar` (onboarding), the reader toast, `NA`, "One masjid in this prototype", the backup note. Believed dead, UNVERIFIED: `T.proto`, `T.codproto` (they mention `000000`), the `Ahmed` fallback and `ST.sim`; removing them also needs the owner's yes. Two renderers are allowed for not-designed screens; the rest wait for phases 5 and 6 | Any other copy |
| P3-10 | First production release | PLAYBOOK 7, 9.4 | G version PR, R release request; M; large | sw.js, index.html, js/app.js through `tools/stamp.mjs` only | Needs P3-7c, 8a..d, 9 for the onboarding strings, 12, and the backup note unless a flag hides Back up. Check `guard-register` (below) is green. Release evals pass on the live URL; owner phone test; owner Approve | Anything else |
| P3-11 | `guard-register`: production PRs fail while any item in `content/REGISTER.md` is pending | PLAYBOOK 8 | R, S, medium | Lead PR: tools/guards/register.mjs, ci.yml | Only if decision 6a. A pending item makes it red; all approved makes it green; it runs only on PRs into production | Judging religious content |
| P3-12 | Reminders step hidden until push exists | HANDOFF 5.2 step 8, 6.10 | Y, S, medium | js/onboarding.js, index.html | Blocked by decisions 15 and 12 (the progress bar reads "1 / 8" and the Ready screen shows a "Reminders on" chip: both are copy). The step is skipped, the rest still walks to Today | Push |
| P3-13 | Hidden onboarding scenes can be reached with the Tab key (42 controls, found by the S-8c test; a keyboard or screen-reader user lands on invisible buttons) | S-8c finding, `tests/pwa/KNOWN-A11Y-GAPS.md` | Y, M, medium | js/onboarding.js, css/onboarding.css, tests/pwa/a11y-known.json | Fix is a product change (for example `inert` or `visibility:hidden` on scenes that are not on screen); the allowlist in `a11y-known.json` shrinks to 0 and its `max` is lowered in the same PR; Tab order on every step equals the visible controls | Copy, redesign |

### Phase 4: History and Streak (starts after phase 3 is live)
`css/app.css` is edited by one ticket at a time, in this order: P4-1, P4-2, P4-3, P4-5. Each has its own spec file. P4-4 touches `js/app.js` and runs alone.
| ID | Goal | Spec | Lane, size, tier | Files allowed | Acceptance tests | Out of scope |
|---|---|---|---|---|---|---|
| P4-1 | Month calendar matches the design | HANDOFF 5.4, 025, 026 | Y, M, medium | css/app.css, tests/e2e/history-month.spec.mjs | 45 seeded fake days: day dots equal the seeded state; days before joining and future days disabled; month arrows work; golden after approval | Copy |
| P4-2 | Day sheet: see, mark or clear a past day | HANDOFF 5.4 | Y, M, medium | css/app.css, tests/e2e/history-day.spec.mjs | Tap a day: sheet with five rows; tapping a row marks or clears it and `falah_v1` changes accordingly; tiles update | Rules beyond the design |
| P4-3 | Streak tab: number, best run, sky, milestones, week grid (brothers and sisters) | HANDOFF 5.5, 6.6, 023, 024, 066 | Y, M, medium | css/app.css, tests/e2e/streak.spec.mjs | Seeded 3 full days: streak 3; a missed day resets it; best run correct; first-day rule respected; milestones 7, 30, 100 | Jamaat streak, tip card |
| P4-4 | Custom streaks (add a streak sheet and cards) | HANDOFF 5.5, 051 | R, M, large | js/app.js, js/store.js, tests/unit/store.test.mjs | New stored shape versioned; a migration test loads the old shape; no data lost; suggestions as designed | Backend |
| P4-5 | History and Streak in three languages and RTL | HANDOFF 5.4, 5.5, 8 | Y, S, small | css/app.css, tests/e2e/i18n-history.spec.mjs | No overflow, right-to-left mirrored, goldens after approval | Translation |
Pause-day rules (neutral days) are phase 8 and religious: locked.

## 4. Open decisions (numbers 1 to 8 keep the PLAYBOOK 3 numbering; the Lead asks one per message, with options, cost and pick)
1. **Real sign-in method (blocks release).** (a) Email code via personal Supabase plus Resend; a domain about 10 to 15 USD a year; the free tiers have limits (a free Supabase project pauses when idle; Resend has a daily cap) (est.). Pick. (b) SMS, paid per message. (c) WhatsApp, Meta verification, paid.
2. Repo name: decided, `askmabdullah/falah-app`, public since 5 Dec 2026 (docs/decisions 001).
3. **Prototype-sounding copy.** (a) The owner writes the final wording. Pick. (b) Keep until phase 3 ends. Cost: none. See P3-9.
4. **Country list** (12 today). (a) Keep 12 until launch. (b) About 35 with a method per country that the scholar confirms. Pick, later. (c) All. Cost: one M ticket and scholar time.
5. **2FA** on GitHub, approver and Vercel. (a) All, now. Pick. Cost: none.
6. **Scholar sign-off before the first public release.** (a) Required for all religious text; `guard-register` enforces it (P3-11). Pick. (b) Family beta first, marked pending. (c) None. Cost: Mufti Asad's time.
7. **Staging on the phone as a home-screen app** (Vercel login wall on previews). (a) Turn the wall off for previews: staging URLs are guessable, the code is public anyway, and staging accepts any 6-digit code until real sign-in exists. (b) Keep the wall, test in Safari tabs. Pick until real sign-in exists. (c) Vercel Pro, 20 USD a month.
8. **Vercel plan and the author rule.** The repo is public. PLAYBOOK 5.2 describes private repos; whether the Hobby author check applies to a public repo is UNVERIFIED. (a) Stay free, one author per commit. Pick. (b) Pro if a deploy is blocked, 20 USD a month.
9. **Sign-up screen has an Email and Phone switch.** (a) Hide Phone until a phone method exists (design change: your yes). Pick. (b) Keep both. Cost: (b) paid SMS.
10. **A returning user on a new device has no data (no sync).** (a) After sign-in run onboarding steps 1 to 7 again, then Today (flow change: your yes). Pick. (b) Hide "Used Falah before? Sign in" until sync exists. Cost: one S ticket.
11. **What the first release shows.** (a) All tabs as they are. (b) Hide unfinished tabs behind flags: Masjid, Circle, Qaza, Sisters; keep Today, Streak, More. Pick (b). Costs: the brothers' nav shows 3 icons; the missed sheet text "It waits in Qaza" and the Streak row "Qaza, private" must also go (a copy change, your yes); one M ticket (P3-6).
12. **All new user-facing wording** (email text, error messages, privacy page, terms, the strings of P3-9 and P3-12): (a) the owner writes it in English, Roman Urdu and Urdu. Pick. (b) The Lead drafts, the owner approves each line. No agent writes copy on its own; the Lead only lists the strings that are needed.
13. **Truth source for prayer times and Qaza values.** All golden cases are `regression` today. (a) The owner names an outside source. Pick. (b) Regression only. Cost: owner time.
14. **Setup PRs change locked paths before rules exist.** (a) The owner taps Merge once on each (a one-time exception to "owner never merges", recorded in docs/decisions). Pick. (b) The Lead merges them after green checks.
15. **Reminders step (designed) with no push yet.** (a) Keep it; the switch only saves the choice; the text says nothing false. (b) Hide the step until push exists (P3-12). Pick (b). Needs your yes (design change).
16. **Error reports from users' phones** (decide before the public launch). (a) None at launch; the owner's own reports. (b) A minimal privacy-safe report into the personal Supabase project. Pick later. (c) A paid error service. Cost: (b) one M ticket.
17. **Accessibility tool.** (a) Structural checks only. Pick. (b) Add `@axe-core/playwright` (dev only) in phase 10. Cost: none.
18. **Main branch approvals.** (a) Approver only for locked paths. Pick; UNVERIFIED whether GitHub enforces code-owner review at 0 required approvals. (b) The approver on every PR: one more tap each.
19. **Export, delete, privacy and terms: where they live and what they look like** (HANDOFF has no design). (a) The owner designs or approves a placement. Pick. (b) Plain text pages under More, Settings. Cost: none.
Decided on 5 Dec 2026 (docs/decisions 001): repo public; the Claude account `waniletechnologies@gmail.com` counts as personal for Falah (an exception to PLAYBOOK law 6, the owner's words); approver is a new free GitHub account (pending his confirmation).

## 5. Risks (PLAYBOOK 16, one mitigation each)
1. No real sign-in: first release blocked until P3-7c; production refuses fake codes (unit test and live smoke).
2. Religious content unreviewed: locked by hash, `content/REGISTER.md` shows pending; the gate is decision 6.
3. Sensitive data: device only; privacy design before any sync.
4. Vercel free plan author rule: one author per commit with `guard-authors`; the S-4 drill proves the path; paid fallback (decision 8).
5. Large shared-scope files: `guard-globals`, one PR per large file, a fixed order (section 3).
6. Service worker and versions: `guard-version`, the version PR and `guard-files`; between version PRs staging can mix files, so use the PR preview link.
7. Prayer-time correctness: unit regression cases now; truth cases once decision 13 names a source.
8. iPhone home-screen limits (notifications, system-cleared storage, safe areas): WebKit tests and a real iPhone test before launch.
9. Prototype leftovers in copy: `guard-strings` with exact counts of 4 known kinds (prototype, `000000`, Ahmed, `ST.sim`) that can only shrink; fixed through P3-9.
10. Only 12 countries: decision 4.
11. Data lost on clearing the browser: export in P3-8a; sync only after its own decision.
12. No error visibility: decision 16 before the public launch.
13. Vercel free limits (rollback one deploy deep, usage terms): read the terms before launch; the drill checks rollback.
14. One owner who is not a developer: every gate is a machine; each approval is a product question; S-11 click guides.
15. A public repo shows all code: secret scan and push protection on; no secrets ever (law 7).
16. A PR could weaken a guard: guards, locks, workflows and `vercel.json` are locked paths owned by the approver.
17. CI and golden rendering may differ between the Lead's computer and the GitHub runner: UNVERIFIED until the first CI run; goldens are approved only after it.
18. The Claude sign-in on the Bot's computer lapses on 2 Jan 2027 and uses the company-named account: the Lead reminds the owner two weeks before; no repo or service access sits behind it.

## 6. Test plan per phase
| Phase | Unit | e2e (Chromium and WebKit, real taps, fixed clock) | Visual | PWA, a11y, perf |
|---|---|---|---|---|
| 1 | Store, Auth | Splash, first open and reopen, safe areas | Splash, Welcome goldens | Manifest, SW offline, byte budgets |
| 2 | Times: 11 named methods plus one angle-based country, high latitude, day change | Today, I prayed, Undo, missed sheet | Today states | Budgets hold |
| 3 | Auth (real), RLS if tables exist | 3 languages and RTL, school, sign-in, production refusal | Onboarding per language | Installable over https |
| 4 | Streak rules, Store migration | History month and day, streak, custom streaks | History and Streak goldens | Budgets hold |
| 5 | Jamaat time rules | Masjid flows | Masjid screens | Budgets hold |
| 6 | Settings storage | More pages, tasbih, free count | More screens | Budgets hold |
| 7 | Qaza maths: 40+ cases (regression, then truth) | Qaza calculator to home | Qaza screens | Budgets hold |
| 8 | Pause and neutral-day rules | My days, pause, Today on pause | Sisters screens | Budgets hold |
| 9 | none | Circle UI states | Circle screens | Budgets hold |
| 10 | all | Full run | All screens | Lighthouse, reduced motion, accessibility |
Rules: the builder also drives the real UI and attaches screenshots. A planted bug must turn each gate red (built locally for unit, e2e, pwa and locks; UNVERIFIED on GitHub until CI runs). The suite stays under 10 minutes. No test is skipped or weakened.

## 7. Setup status on 6 Dec 2026, early morning (evidence: proof files on the Lead's computer; branch and commit named in SUMMARY.md)
On GitHub today: only the baseline on `main` and `production`, and the laptop branch `laptop-phase-1-2`. Everything else below is local commits, not pushed, and CI has never run on GitHub.
| Ticket | State |
|---|---|
| S-0, S-1 | Passed (S-1: baseline on both branches) |
| S-2, S-3, S-4, S-5, S-7 | Owner steps and scripts prepared; clean commits for S-5 ready (same files as the laptop: the tree hashes are equal; no co-author lines) |
| S-6 CI | Built, reviewed by a second model, fixed; guards pass locally with a self-test |
| S-8 Tests | Unit (62 tests, three time zones), e2e (21 Chromium tests) and pwa/a11y/perf/console (18 tests) built locally, each reviewed by a second model and fixed. WebKit cannot run on the Lead's computer, only on GitHub (UNVERIFIED) |
| S-9 Locks and goldens | Copy lock and religious lock (470 items, all `pending`) built, reviewed, fixed; the owner must confirm the inventory; 28 golden screenshots are candidates until he approves them (`tests/visual/APPROVED.md` stays empty). CODEOWNERS must also cover `tools/locks/`, `tools/ci/`, `tests/visual/APPROVED.md`, `content/REGISTER.md` (R-2) |
| S-10 Hygiene | Built, reviewed, fixed |
| S-11 (new) | Owner click guides for Supabase, Resend and the domain, needed before P3-7b |

## 8. Release plan
- Live today: the old v1.1 app, unchanged, until the first release.
- Staging is the `main` build (decision 7 for access).
- First release (P3-10): version 2.0.0-2 or later, never 2.0.0-1 again. Needs: real sign-in, export and delete, privacy page and terms, the scholar gate (decision 6), the owner's phone test and Approve. Device-only: all data. Behind flags (decision 11): unfinished tabs. Not in the release: Circle online parts, push, Reminders step (decision 15).
- After that each phase goes live when its exit proof passes and the owner approves.
- Every release: version PR, freeze, release request, owner phone test, one tap, live smoke, tag, link and 3 lines. Rollback: Instant Rollback, then fix through the normal line. After a rollback Vercel holds new releases until the owner promotes one.

## 9. Estimates (est.; elapsed working days with the agents; the owner's own time and decisions are extra)
| Item | Range (est.) |
|---|---|
| Setup PRs merged and rules applied (needs the owner's steps and one CI run) | 1 to 2 days |
| Phase 3 without real sign-in (P3-1 to P3-6, P3-12) | 4 to 6 days |
| P3-7a, 7b, 7c, 8a to 8d (after decisions 1, 9, 12, 19, S-11 and a domain) | 8 to 12 days |
| First release | 1 day after the above, plus the scholar's time (open: depends on Mufti Asad) |
| Phase 4 | 3 to 5 days |
| Token use per S and per M ticket | set after the first 10 tickets (PLAYBOOK 13.1) |
These are guesses. PLAN.md is updated at the end of each phase in a PR.
