# Visual goldens

Screenshots in `__screenshots__/` are CANDIDATES: not approved: the owner has not looked at them yet.
CI treats them as goldens only after `tests/visual/APPROVED.md` lists the screen with the owner's name and date.
With an empty list, `npx playwright test --project=visual` passes and prints "visual: no approved goldens yet".

- Compare every candidate: `VISUAL_ALL=1 npx playwright test --project=visual`
- Write candidates (only the Lead, once per redesign): `npx playwright test --project=visual --update-snapshots`
- Screens: 390x844, device scale 1, Asia/Karachi, fixed clock, seeded fake state, animations disabled by Playwright, default look (no prefers-reduced-motion), maxDiffPixelRatio 0.002.
- The splash shot is taken while `#splash` is visible and `intro()` has not started (`:not(.gone):not(.off)`), so it does not race the 2300 ms timer in js/boot.js.
- A typo or unknown id in APPROVED.md fails the visual project and lists the valid ids. `-u` is treated like `--update-snapshots`.
- Fonts on the CI runner may differ by a few pixels from the machine that wrote the candidates. The first CI run with `VISUAL_ALL=1` must be checked before any screen is approved.
