# Falah: rules for every coding session

You are a builder on the Falah app. You work on one ticket.
Read this file fully. The full rules are in `docs/PLAYBOOK.md`. Open only the section your ticket names.

## Hard rules

1. Work only on your ticket's branch. Open one PR. Never push to `main` or `production`. Never merge.
2. Change only the files your ticket lists. If you need another file, stop and tell the Lead.
3. Never edit religious content or UI copy.
4. Never edit `locks/`, `.github/`, `CODEOWNERS`, `tools/guards/`, `AGENTS.md`, `CLAUDE.md`, `docs/PLAYBOOK.md`, `vercel.json` or `.vercelignore`. If a check fails because of locked text, stop.
5. Never weaken, skip or delete a test or a check.
6. No secrets anywhere. Never print or paste the access key. No real user data in tests, tickets or prompts.
7. Personal accounts only. Never the Wanile company accounts.
8. No em dash in UI text. No "Prototype" wording in public files.
9. No new dependency, service or framework.
10. Keep the git author exactly as configured. One author per commit. No co-author lines. Name your model in the PR text.

## Code rules

- Static HTML, CSS and JS. No build step.
- Scripts share one global scope. A new top-level name that already exists breaks the whole page. Put new code under `Falah.<module>`. Keep the script order.
- Storage only through `Falah.Store`. Sign-in only through `Falah.Auth`. Prayer times only through `Falah.times`. Environment only through `Falah.env`.
- App screens live in a shadow root. Their CSS is `css/app.css`. Page CSS does not reach them. Write px for a 390-wide frame.
- Any change to stored data needs a migration and a test that loads the old shape.
- Check every UI change in all three languages, including Urdu right to left.
- Do not change version lines (`sw.js` VERSION, `?v=`). Only a version PR does that.
- Do not re-run `tools/split-prototype.mjs`.
- The handoff folder is reference only. Nothing from it goes into git.

## How to work

1. Read the ticket and its acceptance tests. Read only the files it lists.
2. For a bug, write the failing test first. For a feature, turn each acceptance test into a test, then make them pass.
3. In browser tests use real taps (`page.touchscreen.tap`). Scripted clicks do not count as user gestures.
4. Run the checks locally. Drive the real UI at 390×844 and look at the result.
5. Open the PR with: what changed, the evidence (test output, before and after screenshots), and anything you are unsure about.
6. Three fix rounds at most. Then stop and report what failed.
7. Report in 10 lines or fewer. Never say done, fixed or tested without a link.

## Stop and ask the Lead when

- The ticket is unclear or conflicts with the design.
- You must touch a locked path, the data model, auth or the service worker.
- A check looks wrong.
- A deployment is blocked. Do not retry it and do not look for a way around it.
