# Evals

`prayer-times.json` holds fixed cases for `Falah.times`, checked by `tests/unit/times.test.mjs` with a tolerance of 0.002 hours.

There are two kinds of case:

- `regression`: the expected times are what the code produced when the case was written, rounded to 3 decimals. They catch accidental change. They do not prove the times are right.
- `truth`: the expected times come from an outside source named by the owner (PLAYBOOK 9.2), such as a published timetable. Only a truth case can show that a time is correct.

No truth case exists yet. Every case here is `regression`. Do not label a case `truth` until the owner names the source.

Each case is `{id, kind, city, lat, lng, tz, date, code, method, expected}`. `method` is the Fajr and Isha settings the app builds in `method()` in `js/onboarding.js`. The test adds `asr: 2` (Hanafi) and `code`.
