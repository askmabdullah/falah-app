# locks/copy

Every word a user can see, recorded byte for byte (UTF-8, LF, keys sorted).

| file | what it holds |
| --- | --- |
| onboarding.en.json, onboarding.ro.json, onboarding.ur.json | the `T` text table of js/onboarding.js in one language (`table`), and the visible text of each onboarding scene of index.html in that language (`scenes`) |
| screens.json | the visible text of every app screen in `FX.scr` (js/screens.js), keyed `<b or r>.<screen id>` (b = brothers, r = sisters) |
| app-strings.json | string literals in js/app.js, js/onboarding.js (outside `T`) and js/boot.js that look like user copy |

Produced by `node tools/locks/extract-copy.mjs --write` from the running app (Chromium, 390x844, fixed clock, Asia/Karachi).
CI runs `node tools/locks/extract-copy.mjs` (no flag): it re-extracts and fails on any difference. Nothing here is ever rewritten by CI.
Changing any of it needs the approver (the owner). Builders never write, fix or translate this text.
