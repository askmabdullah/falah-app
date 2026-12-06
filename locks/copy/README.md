# locks/copy

Every word a user can see, recorded byte for byte (UTF-8, LF, keys sorted).

| file | what it holds |
| --- | --- |
| onboarding.en.json, onboarding.ro.json, onboarding.ur.json | the `T` text table of js/onboarding.js in one language (`table`), the visible text of each onboarding scene of index.html after `applyText()` but before the step is visited (`scenes`), and the visible text of each scene while it is the active one during a real walk (`scene.<id>`) |
| screens.json | the visible text of every text-bearing field of every app screen in `FX.scr` (js/screens.js), keyed `<b or r>.<screen id>.<field>` (b = brothers, r = sisters; fields h = header, b = body, c = button and overlay copy). `k` (kind) and `bg` (a CSS gradient) hold no user text and are omitted. |
| app-strings.json | string literals in js/app.js, js/onboarding.js (outside `T`) and js/boot.js that look like user copy |

Produced by `node tools/locks/extract-copy.mjs --write` from the running app (Chromium, 390x844, fixed clock, Asia/Karachi).
CI runs `node tools/locks/extract-copy.mjs` (no flag): it re-extracts and fails on any difference. Nothing here is ever rewritten by CI.
Changing any of it needs the approver (the owner). Builders never write, fix or translate this text.

## Known gaps
- The `scenes` values are still taken once per language, before any step is visited, so text that is filled in only after the user arrives (for example the ready card on `s6`, or values typed into a field) stays at its default in `scenes`. The `scene.<id>` keys are the same scenes captured while they are active, during a real walk with taps, in each language. All 12 onboarding scenes (Welcome through the code step) are reached in English, Roman Urdu and Urdu without a network. The six-digit code itself is never typed, so `scene.sCode` is the code screen before any code is entered.
- Attributes such as aria-label and placeholder are not captured here (they are not visible text).
- UI copy in `FX.today`, `st`, `cz` and `sheet` that is not religious is not in this lock (only `FX.scr` plus the onboarding walk and the app-strings filter).
