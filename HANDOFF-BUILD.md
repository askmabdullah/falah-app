# Falah: build handoff (state on 5 Dec 2026)

This note is for the agent taking over the Falah front-end build. It covers what Abdullah asked for, what is already built, how the code is laid out, how to test and deploy, and what comes next. Read it fully before you change anything.

Owner: Muhammad Abdullah. Write to him in **Roman Urdu** (Urdu in Latin letters, not Urdu script), short and plain.

---

## 1. The job, in Abdullah's words (his brief, all 12 rules still apply)

> Build the real front end and put it live on our link: https://falah-app-eta.vercel.app
> 1. First look at the falah-app code and the current Vercel project. Keep the existing stack and deployment. If there is already auth or a backend, wire the new screens to it. If not, keep data on the device behind one small data layer, and tell me which parts are device-only.
> 2. Send me a short plan (stack, structure, how you will follow the build order in section 12 of HANDOFF.md), then start right away.
> 3. Match the prototype exactly: layout, spacing, type, colour and animations. Do not redesign or simplify anything without asking me.
> 4. Keep the splash exactly as it is: the logo letters light up in the five prayer colours, then turn black. A short version plays on every app open.
> 5. Copy stays exactly as written. No em dashes in any UI text. Do not invent or change any religious content (hadith, dhikr, rak'ahs, Qaza rules). It is waiting for my scholar's review.
> 6. Only the Hanafi school is selectable. The others show "Coming soon".
> 7. It must feel like a native app on iPhone Safari and work as a home-screen app (PWA, safe areas, no browser bars).
> 8. Leave out everything in section 11 of HANDOFF.md (prototype tools, sample data, test notes, the fake code). If there is no real email or phone code sign-in yet, tell me before the first release. Never ship a fake code screen.
> 9. This is my personal project: my GitHub askmabdullah and my Vercel only. Never use the waniletechnologies company account.
> 10. The falah-handoff folder is reference only. Keep it out of git and out of the build.
> 11. Deploy a preview after each phase. Put it live on https://falah-app-eta.vercel.app once splash, onboarding, sign-in and Today work end to end, so the live link never shows a half-built app. After that, each finished phase goes live. Always keep the previous deployment so we can roll back.
> 12. After each phase, send me the link and 3 lines: what is live, what is device-only for now, what is next.

Extra owner rules from earlier work:
- Ask before changing copy, removing a feature, touching auth, or anything religious.
- No Noor points, levels, ranks or ads. Tone is calm and never guilt-based.
- Prefer scripts over LLM calls in the product. Use small models for small jobs.
- Never use the company account for this project. That covers Wanile, waniletechnologies, and the company Supabase or Vercel.

---

## 2. Where everything is

| What | Where |
|---|---|
| App code (git repo) | `D:/omen claude/falah-app` |
| Design handoff, **reference only** (never in git or the build) | `D:/omen claude/falah-handoff-ref/v2/falah-handoff/`, which has `HANDOFF.md`, `PROMPT.md`, `prototype/index.html`, `prototype/source/*`, `screens/` (79 shots), `logo/`. v1 is in `falah-handoff-ref/v1` (older, ignore). |
| Design spec you must follow | `falah-handoff-ref/v2/falah-handoff/HANDOFF.md`. §2 app map and the "not designed yet" list, §3 tokens, §4 motion, §5 screens, §6 logic, §7 data, §9 edge cases, §10 religious copy, §11 do not ship, §12 build order. |
| Live site (still the OLD v1.1 app) | https://falah-app-eta.vercel.app |
| Latest preview (new build, phases 1 and 2) | https://falah-e9vzjsm79-askmabdullah-7212s-projects.vercel.app (Vercel login protected; open it while logged in to Vercel) |
| Vercel | Personal team "askmabdullah-7212's projects" (hobby), project `falah-app`, `projectId prj_wzjAQjsT14lgBqBwKPC3BvDJUDs0`, `orgId team_NBM304FsFLwFAY10t8ASGHGe`. Linked in `.vercel/project.json`. CLI user `askmabdullah-7212`. |
| GitHub | **Not pushed yet.** No remote. `gh` is not installed. Abdullah wants it under his `askmabdullah` account; ask him for the repo name. |
| Old app (v1.1) | `falah-app/_old/` (kept for reference, excluded from deploys by `.vercelignore`) |
| Playwright for visual checks | `D:/omen claude/falah-designs/node_modules/playwright-core` + Chromium at `C:/Users/askma/AppData/Local/ms-playwright/chromium-1194/chrome-win/chrome.exe` |

If you are on a different machine, you need a copy of `falah-app` (the repo) and the handoff folder (`falah-handoff-ref/v2/falah-handoff`). Ask Abdullah for the two handoff zips if you only have the repo.

Git commits so far:
- `6a5bdba` Baseline: Falah v1.1.0 PWA before the new design build
- `3f68f4e` Phase 1 + 2: new Falah design (foundation, splash, onboarding, Today)
- (this file is committed after that)

Repo-local git identity: `askmabdullah <askmabdullah@users.noreply.github.com>`, `core.autocrlf false`.

---

## 3. Approach taken (and why)

The prototype is plain JavaScript and already does everything exactly, including the motion. So **the prototype's own code was ported almost unchanged** into production files, not rewritten in a framework. This is the only way to guarantee rule 3, the exact match. The stack stays the same as before: static HTML, CSS and JS with no build step, deployed by the Vercel CLI.

The prototype was one closure. In production it is split into classic `<script>` files that share the global scope, so **load order matters** (see §4). `tools/split-prototype.mjs` did the one-time split. From now on, edit the files by hand. Do not re-run the splitter, because it would overwrite the production fixes.

---

## 4. Code map

`index.html`: the shell. It holds the head (viewport-fit=cover, apple web-app metas, manifest, icons, fonts.css, onboarding.css, a prefetch of app.css), the splash, all 12 onboarding scenes, the country sheet, the date sheet, and `<div id="fx"></div>`, where the app mounts. Scripts load in this order (all with `?v=<version>`):

1. `js/vendor/adhan-4.4.3.umd.min.js`: prayer time library (MIT, licence file alongside)
2. `js/times.js`: `Falah.times(lat,lng,tz,dt,o)`. It uses adhan with a named method per country (PK, IN and BD use Karachi; SA UmmAlQura; EG Egyptian; MY Singapore; US NorthAmerica; TR Turkey; GB and MA MuslimWorldLeague; IR Tehran; any other country uses its angles from the `C` table). Madhab is always Hanafi, with the recommended high-latitude rule. It returns fractional hours in the city's own clock and is cached per day.
3. `js/auth.js`: `Falah.Auth.send(mode,dest)` / `verify(mode,dest,code)`. **There is no real backend.** On `falah-app-eta.vercel.app` it refuses every code. On preview and localhost it accepts any 6 digits, for testing. `Falah.Auth.real=false`.
4. `js/store.js`: `Falah.Store.load/save/clear`. This is the one data layer. It uses localStorage key `falah_v1` and holds one object in the HANDOFF §7 shape. It strips the prototype-only fields `sample`, `sdays` and `sim` on every load and save. A backend plugs in here.
5. `js/land.js`: `const LAND`, the globe dots for the country step.
6. `js/screens.js`: `const FX`, every app screen's markup with exact inline styles (this is the prototype's data.json).
7. `js/onboarding.js`: splash, 12 steps, 3 languages (the `T` object), countries and cities (`C`, `CS`), state `S`, `go(n)`, `timesFor`, accents. Patches: no `__NOW`; `ptimes` calls `Falah.times`; `method()` returns `{asr, code}`; sendCode and checkCode go through `Falah.Auth`; and `buzz` only vibrates after a user gesture.
8. `js/app.js`: the app after onboarding. It renders into a **shadow root** on `#fx`, holds `ST` (state, saved via Store), and contains the tabs, pages, flows, sheets, toasts, Today engine (`fxNow`, `renderToday`, `tickToday`), History, Streak, Masjid, Circle, Qaza, Sisters, Dhikr and Tasbih. Start-up functions: `fxBoot` (returning user), `fxEnter` (after the code step), `fxStart`, `fxBuild` (links `css/app.css` inside the shadow root and refits on load), and `fxFit` (zooms the 390-wide frame to the screen width and sets `--z`).
9. `js/boot.js`: runs last. It detects the country from the time zone and sets Hanafi. A returning user gets the short splash (`fxLaunch`) and lands on Today. A new user gets the full splash, then Welcome. It also registers `sw.js` on https only.

CSS:
- `css/onboarding.css`: all of the prototype's onboarding and splash styles, plus a production block at the end. That block holds the safe areas (`--sat`/`--sab` from `env()`), the full height on phones, and no overscroll.
- `css/app.css`: the app shell and motion (`:host` rules for the shadow root), plus a production block at the end. That block holds the safe areas inside the app (divided by the zoom `--z`), the nav, the toast, sheets and CTA bars.
- `css/fonts.css` + `fonts/`: self-hosted Geist, Instrument Serif (normal and italic), Amiri, and Noto Nastaliq Urdu. They are regenerated by `tools/fetch-fonts.mjs`.

PWA:
- `manifest.json`: standalone, portrait, white theme, icons.
- `icons/`: the arch mark on white, generated by `tools/make-icons.mjs` from `logo/falah mark.svg`. Abdullah may change the icon later.
- `sw.js`: versioned cache `falah-<VERSION>`. Pages are network-first with the cache used offline. Files with `?v=` are cache-first. Old caches are deleted on activate.

Tools (not deployed):
- `tools/stamp.mjs <version>`: sets the sw.js VERSION and every `?v=` in index.html and in app.js's stylesheet link. **Run it before every deploy with a new version** (current version `2.0.0-1`), or phones may mix old and new files.
- `tools/serve.mjs`: local static server.
- `tools/look.mjs <outdir>`: serves on :5199 and opens Chromium at 390×844 (2x, touch, Asia/Karachi). It screenshots the splash and Welcome, prints every console error, warning, failed request and 4xx, and runs optional steps from `STEPS=<file>`.
  - `tools/look-onb.mjs`: full onboarding to Today, every tab, then a reopen (short splash).
  - `tools/look-today.mjs`: the I prayed sheet, save, Undo toast.
  - `tools/look-earlier.mjs`: taps the earlier Fajr chip and opens the missed sheet.
  - `tools/look-safe.mjs`: fakes iPhone safe areas (47 top, 34 bottom).
- `tools/test.mjs`, `tools/smoke.mjs`: **stale (old v1.1 app). They need rewriting for the new app.**
- `tools/split-prototype.mjs`: one-off, already run. Do not re-run it.

`.vercelignore`: design-source, screenshots, tools, node_modules, *.md, redesign, _old, falah-handoff. `.gitignore`: .vercel, node_modules, screenshots/, redesign/, design-source/, falah-handoff/.

Verified on the preview deploy that only the app files are uploaded: css, fonts, icons, js, index.html, manifest.json, sw.js.

---

## 5. What is done and verified

**Phase 1, foundation:** fonts, the shell (nav pill, pages, flows, sheets, toast), the manifest and icons, the service worker, and the safe areas. The splash has the colour wave and the letters then turn black. The short splash runs on every open for returning users.

**Phase 2, Today:** checked so far, all with zero console errors at 390×844:
- live adhan times (Hanafi, Karachi method for PK)
- hero states
- prayer chips
- the first-day rule (earlier prayers show "Earlier" in dashed outline and the welcome card)
- the I prayed sheet (jamaat or alone, rak'ah chips, Save)
- after praying: next-prayer hero, the "Add your masjid" row, the "Before you sleep" card
- the "Isha marked / Undo" toast
- the missed-prayer sheet from an earlier chip (Yes on time / Yes but late / Not yet)
- the 5-second live re-render

**Phase 3, mostly working already, because it came with the prototype:** all 12 onboarding steps walk through end to end to Today. Language switching and RTL code exist; they still need a proper check. The school step should offer Hanafi only, with the other schools showing "Coming soon"; this also still needs a proper check.

Removed, per HANDOFF §11:
- the "Prototype tools" row and sheet
- the sample-data switch
- the simulated clock (`__NOW`, `ST.sim` is stripped)
- the grey "Prototype:" notes on the sign-up and code screens
- the "That was the onboarding" end card
- the prototype colour-scheme bar
- the window `__fx` / `__NOFX` hooks
- the default name "Ahmed"

Small changes made without a design change:
- The share text separator is now " · " instead of an em dash.
- The country sheet note "A sample of twelve countries, for this prototype" is removed. **Abdullah has been asked for the wording.**

Not yet checked:
- Lighthouse installable
- a real iPhone in Safari and as a home-screen app
- Urdu and RTL screens
- sisters' Today

---

## 6. Open decisions waiting for Abdullah (do not decide these yourself)

1. **Real sign-in. This blocks the first production release.** No auth or backend exists. Options already explained to him:
   - **(a) Recommended:** email code via his own personal Supabase project plus Resend. It needs a domain he owns, because Resend sends only to your own address without a verified domain, and Supabase's default email only reaches project members.
   - (b) SMS code. It is paid per message in Pakistan.
   - (c) WhatsApp code. It needs Meta Business verification, not started, and is paid.

   He has not chosen yet. Use his **personal** accounts only, never the Wanile company Supabase or Vercel. When it is built, implement `Falah.Auth.send/verify` against it and set `real=true`. Then decide with him whether `Falah.Store` should sync to the backend.
2. **GitHub repo name** under `askmabdullah`, and how to log in (install `gh`, or he pushes it himself).
3. **Prototype-sounding copy still present.** It is kept exactly as written because the copy rule says so. Ask before changing it:
   - `T.locno`: "Location is not available in this preview…"
   - `T.locfar`: "…outside this sample list…"
   - In `js/app.js`:
     - `'The reader is not in the prototype yet'`: allowed by §11 for screens that are not designed.
     - `NA='Not in the prototype yet'`: allowed only for the §2 not-designed screens.
     - `'One masjid in this prototype'`: phase 5.
     - backup `'Prototype: nothing is saved'`: phase 6. HANDOFF §11 says the grey "Prototype" note on the backup screen must not ship.
4. **Only 12 countries** in the country list (`C` table). Should the list be expanded? Which ones?
5. Vercel account has **no 2FA**. Remind him to turn it on.

His last question was "how will you make it live?". Answer given: `vercel deploy --prod` from the repo, with the old deployment kept for Instant Rollback in the Vercel dashboard. It will not go live until real sign-in exists, because the live domain refuses codes and new users would be stuck on the code screen.

---

## 7. Next work, in order (HANDOFF §12)

3. **Onboarding and sign up/in:**
   - finish real auth (decision 1)
   - check all 3 languages and Urdu RTL against `screens/`
   - check that only Hanafi is selectable on the school step
   - check that "Used Falah before? Sign in" works
   - then **first production release**: run stamp, deploy `--prod`, and check the live URL
4. **History and Streak:** custom streaks, sky, milestones, week grid.
5. **Masjid** (brothers): add, times, my masjid, leave time.
6. **More, Settings, Qibla, Dhikr, Tasbih, Free count.**
7. **Qaza:** start, calculator v2 (exact maths, from the prototype only), result, hand edit, plan, home.
8. **Sisters:** My days, pause, Today on a pause day, neutral days everywhere.
9. **Circle:** complete the UI; join, nudges and cheers wait for the backend.
10. **Polish:**
    - a motion pass against the prototype
    - reduced motion, accessibility, offline
    - Lighthouse
    - rewrite `tools/test.mjs`
    - remove the dead `ST.sample` branches in app.js. They are unreachable now because Store strips `sample`, but they are still in the code.

The screens for phases 4 to 9 already exist and render, because they came with the prototype. The work in each phase is to check every state against `screens/` and HANDOFF §5, §6 and §9, remove anything from §11, and fix gaps. Do not design the screens in the "not designed yet" list (HANDOFF §2). They keep their "Coming soon" or "Not in the prototype yet" toast.

---

## 8. How to work

**Local check:**
```
cd "D:/omen claude/falah-app"
node tools/look.mjs screenshots/x                        # splash + welcome + console errors
STEPS=tools/look-onb.mjs node tools/look.mjs screenshots/x
```
Compare the shots with `falah-handoff-ref/v2/falah-handoff/screens/<same screen>.jpg`. The goal is "ERRORS: none".

**Release (after each phase):**
```
node tools/stamp.mjs 2.0.0-2        # new version every deploy
git add -A && git commit -m "..."
npx --yes vercel deploy --yes       # PREVIEW, then: npx --yes vercel ls falah-app  (to get the URL)
npx --yes vercel deploy --prod --yes   # PRODUCTION, only when allowed (see rule 11 and decision 1)
```
Rollback: Vercel dashboard → falah-app → Deployments → previous production → Instant Rollback.

Then send Abdullah the link and 3 lines in Roman Urdu: what is live / what is device-only / what is next.

**Gotchas:**
- Shared global scope. A new top-level `const` with an existing name breaks the whole page. Keep the script order.
- `css/app.css` lives inside the shadow root (it is linked there by `fxBuild`), so light-DOM CSS does not reach the app screens, and the other way round. CSS custom properties do inherit into it, which is how `--sat`/`--sab` reach the app.
- App screens are a 390-px frame zoomed to the screen width (`fxFit`). Write px values as if the screen were 390 wide.
- Programmatic clicks in Playwright do not count as user gestures. Use `page.touchscreen.tap` for real taps.
- Preview URLs return 302 to Vercel login for anyone not logged in. That is normal.
- On this Windows PC, the Bash tool halves double backslashes even in heredocs. Write regex-heavy scripts with a file-writing tool, or with Python.
- Religious text (hadith, dhikr, rak'ah lists in `RAK`, Qaza rules) lives in `js/screens.js`, `js/app.js` and `js/onboarding.js`. Never edit it. It is waiting for Mufti Asad's review.
