# Falah — project handoff

Falah is a salah (five daily prayers) habit app for Pakistan and South Asia. A PWA pilot is
built, tested and live. This file is the brief for whoever picks up the coding.

Owner: Muhammad (Wanile). He is the only person who decides product, design and religious
questions. Reply to him in Roman Urdu, not Urdu script.

## Live now

- **URL:** https://falah-app-eta.vercel.app (Vercel project `falah-app`, personal account)
- **Code:** `D:/omen claude/falah-app`
- **Version:** v1.1.0 (service worker cache name `falah-v1.1.0`)
- **Install:** Android Chrome → Add to Home screen; iPhone Safari → Share → Add to Home Screen

## Stack

Plain HTML/CSS/JS, no framework, no build step. Everything is in localStorage; there is no
server and no account anywhere.

```
index.html          app shell, loads the scripts in order
css/app.css         all styles (design language from the Claude Design prototype)
css/fonts.css       self-hosted Geist, Geist Mono, Noto Nastaliq Urdu, Amiri
js/vendor/adhan-4.4.3.umd.min.js   prayer-time maths (vendored, pinned)
js/store.js         localStorage, defaults(), export/import
js/prayer.js        adhan wrapper: windows, Hijri, Qibla, city list
js/content.js       daily-light (hadith/ayah) pack, region-aware
js/auth.js          Falah.Auth — DEMO ONLY, no network call
js/onboard.js       the 18-step first-run journey, owns #app until settings.onboarded
js/app.js           every main screen; render() + the A{} action map
js/notifications.js Phase 2 placeholder, already called by app.js
sw.js               versioned cache, network-first HTML, cache-first assets
tools/serve.mjs     local static server
tools/test.mjs      the test suite (Playwright)
design-source/      the original Claude Design prototype, untouched reference
screenshots/, screenshots/v2/
```

### Architecture notes

- `js/app.js` renders HTML strings and sets `root.innerHTML` in `render()`. Actions are
  `data-act="name"` attributes dispatched through the `A{}` map.
- `L(en, roman, urdu)` returns the string for the current language. **Every new string needs
  all three.** Urdu flips the whole layout to RTL.
- The mark-prayer sheet updates **in place** (the `PATCH` map + `patchMarkSheet()`), has a
  swipe-to-close gesture and `closeSheetAnimated()`. Do not go back to re-rendering the whole
  screen on every tap — that was a reported bug and it is fixed.
- A 1-second interval re-renders on prayer-state changes; it skips re-render while a sheet is
  open or an input is focused.

## Run it

```bash
cd "D:/omen claude/falah-app"
node tools/serve.mjs                      # http://127.0.0.1:5173/   (/?debug=1 for the debug panel)
TZ=Asia/Karachi node tools/test.mjs       # 69/69 must pass
npx vercel deploy --prod --yes            # deploys to falah-app-eta.vercel.app
```

Bump `VERSION` in `sw.js` on every release, and add any new JS file to its `SHELL` list **and**
to `index.html`. `.vercelignore` keeps `design-source/`, `screenshots/` and `tools/` out of the
deploy.

Do not claim a test passed without running it. Screenshot at 390×844 to check a screen.

## Decisions already made — do not reverse these without asking the owner

1. **No points, levels, XP or "Noor" on the five fard prayers.** Removed deliberately: scoring
   worship invites riya, and the strongest competitors avoid it. Streaks stay, framed as
   istiqamah and self-accounting. Milestones ("manzilein") at 7, 40, 100, 365 days show a dua,
   never a title for the person and nothing comparable between people. Grace and streak repair
   are always free — never charge to fix a worship streak.
2. **Privacy:** qaza, missed prayers, notes, focus ratings and excused days are private. The
   family circle (not built yet) must show only "day complete", never which prayer was missed.
3. **Tone:** no guilt, no shame, no "you failed". Warm Roman Urdu. Celebrate with
   "Alhamdulillah" and "MashaAllah", not "Awesome!".
4. **Clutter:** testers said the home screen was overwhelming and prayer status appeared twice.
   The 5-capsule strip, the big streak block and the goal line were deleted. Prayer status must
   appear in exactly **one** place (a test asserts this). Optional sections are user-controlled
   through Customise home.
5. **Onboarding is one question per screen**, choice screens auto-advance with no Next button.
   Keep it that way; it is what makes 18 steps feel fast.
6. **Fiqh:** Hanafi default for Pakistan (later Asr). Ja'fari is supported and switches to the
   Tehran calculation with a combined-view note. Content must stay neutral across maslaks.
7. **Adab on anything shown outside the app** (notifications, wallpaper, widgets): plain Urdu or
   English only. **No Arabic ayah, no Allah's name, no calligraphy** on a lock screen or
   wallpaper — a phone goes into places where that is not appropriate.
8. **Name:** Falah. Several apps are already called Falah/Falaah/Alfalah, so the store listing
   will need a longer name. Not yet trademark-checked.

## Not real yet — be honest about this in the UI

- **Auth is a demo.** `js/auth.js` generates a code locally, shows it in a dashed banner and
  accepts `000000`. No network call exists. "I already have an account" cannot find an account.
- **No backend.** Data lives on one phone. Clearing browser data loses it. Settings has
  export/import as the only safety net.
- **A PWA cannot block other apps**, cannot set a wallpaper and cannot show a lock-screen
  widget. Those need the native Android app.

## What is next, in order

1. **Phase 2 — notifications.** Server-scheduled web push (Supabase; the owner already uses it).
   Escalation: azan → 10 min before jamaat → unmarked after 30 min → last 20 min of the window.
   Every level must be switchable by the user. iOS web push only works once the app is added to
   the Home Screen. `js/notifications.js` is the seam.
2. **Phase 2b — WhatsApp.** Reminders and real OTP through the WhatsApp Business API. Blocked on
   Meta Business verification (Wanile; SECP or FBR documents), which the owner had not started as
   of 27 Nov 2026. **WhatsApp OTP is not free** — roughly $0.03–0.05 a message in Pakistan, so
   keep it as the last escalation step, not the first.
3. **Phase 3 — accounts and the family circle.** Real sign-in, "Ghar wale" circles, gentle
   nudges, parent mode. This is the biggest differentiator; no competitor has it.
4. **Phase 4 — native Android.** App blocking until the prayer is marked (AccessibilityService
   plus a UsageStats/overlay fallback — Play tightened the accessibility rule on 1 Jan 2026 and
   wants a careful declaration), home and lock-screen widgets, offline-scheduled notifications,
   and the lock-screen wallpaper takeover. For the wallpaper, set **only** `FLAG_LOCK` and revert
   with `clear(FLAG_LOCK)`; that avoids needing to read the user's current wallpaper, which
   Android 13 blocks. Exact alarms need the Alarms & reminders permission. Expect Xiaomi, Oppo,
   Vivo, Infinix and Tecno battery savers to kill scheduled work.
5. **Phase 5 — iOS.** Blocked: the owner's Apple Developer enrollment is refused ("your
   enrollment could not be completed"); he emailed Apple support on 24 Nov 2026 and is waiting.
   On iOS there is no wallpaper API at all; use Lock Screen widgets, Live Activities and (iOS 26+)
   AlarmKit instead.

## Open questions for the owner

- Should Daily light be visible by default? All five optional home sections are currently hidden
  for a new user, so a fresh home is quite bare.
- Should sign-up stay mandatory, or get a small "skip for now" so first-time users can look
  around? Hard walls at the start are the most common complaint about competitors.

## Background documents

- Full prototype spec: https://claude.ai/artifact/Km7NXGoXAMMi527RCN8554
- Competitor analysis: https://claude.ai/artifact/JnMdgUVrJAVKXZHn7VrCj6
- Research notes: `D:/omen claude/research_notes/Salah app competitor analysis/`
- The original design: `design-source/index.html` and `design-source/ux-audit.html`

<!-- S-4 rollback drill, 7 Dec 2026. Harmless: .md files are not deployed. -->
