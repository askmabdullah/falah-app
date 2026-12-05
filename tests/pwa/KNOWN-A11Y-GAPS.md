# Known accessibility and offline gaps (recorded by S-8c, not fixed)

`a11y-known.json` is the allowlist the a11y test compares against. The test fails on a new
violation or on more of an old kind. Product code was not changed. Remove an entry when the
product is fixed (the test does not fail on fewer).

## Findings today

| Check | Result |
|---|---|
| Buttons, links, inputs without an accessible name (Welcome, 11 steps, Today, light DOM and `#fx` shadow root) | 0 |
| `img` without alt or presentation role | 0 |
| Duplicate ids (light DOM and `#fx` shadow root) | 0 |
| Welcome reachable with Tab: language buttons, prayer chips, Continue | all reached |
| Tab reaches controls of scenes that are not on screen (Welcome: `back`, `name`, gender `m` and `f`, `tokD`, `tokM`) | 6, allowlisted |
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
