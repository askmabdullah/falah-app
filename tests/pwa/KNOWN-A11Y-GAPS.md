# Known accessibility and offline gaps (recorded by S-8c, not fixed)

`a11y-known.json` is the allowlist the a11y test compares against. The test fails on a new
violation or on more of an old kind. Product code was not changed. Remove an entry when the
product is fixed: a stale entry fails the test until it is deleted and "max" is lowered.

## Tab leaks (product accessibility bug)

Tab can reach controls of scenes that are not on screen (`back`, `name`, `m`, `f`, `tokD`, `tokM`, `tokY`, `go3`, `bnext`, `drD`, `chg`, `go4`, `loc`, `Lahore`, `Karachi`, `Islamabad`, `Rawalpindi`, `Faisalabad`, `Multan`, `Peshawar`, `Quetta`, `goCity`, `HanafiImam A`, `Coming soonS`, `Coming soonM`, `Coming soonH`, `Coming soonJ`, `go5`, `all`, `some`, `new`, `When each pr`, `20 min befor`, `goRem`, `skipRem`, `go6`, `Email`, `Phone`, `aemail`, `codchg`, `code`, `FalahCome to`). This is a product accessibility bug for the owner to decide; the allowlist may only shrink; growing it needs the max number changed in the diff.

## Findings today

| Check | Result |
|---|---|
| Buttons, links, inputs without an accessible name (Welcome, 11 steps, Today, light DOM and `#fx` shadow root) | 0 |
| `img` without alt or presentation role | 0 |
| Duplicate ids (light DOM and `#fx` shadow root) | 0 |
| Welcome reachable with Tab: language buttons, prayer chips, Continue | all reached |
| Tab reaches controls of scenes that are not on screen (Welcome, 42, listed above) | 42, allowlisted, product bug |
| Visible `h1` | Welcome 2 (the splash "Falah" and the hero), steps 1 each, Today 3 (the light DOM scene stays under the app). Recorded, not asserted: the design decides. |
| Text fields | `#aemail` type email, autocomplete email, inputmode email. `#code` autocomplete one-time-code, inputmode numeric. `#name` autocomplete given-name, no inputmode (fine for a name). |

The checks are structural and simplified (no axe). Colour contrast, focus order beyond Welcome,
screen reader output and the Urdu right-to-left layout are not covered. If real axe coverage is
wanted, that needs axe-core, which this ticket may not add: question for the Lead.

## Offline

On a first visit the page is not yet controlled by the service worker, so fonts that are not in the
SW `SHELL` list (here `fonts/NotoNastaliqUrdu-arabic-c1303a.woff2`, requested by the Urdu language
button) are never cached. Offline, that request fails (`net::ERR_FAILED`) and Chromium logs a console
error. The page still works. `sw.spec.mjs` tolerates exactly that URL in the two offline tests and nothing else.
