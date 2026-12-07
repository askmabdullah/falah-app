# 002: pstack and model tiers for the builders

Date: 5 Dec 2026 (Asia/Karachi). Owner: Muhammad Abdullah.

## Context

PLAYBOOK 13.3 wants pstack skills for builders. The owner said yes on 5 Dec 2026, but only if it does not use too many tokens, and only for the Falah folder.

## Measurement (claude-sonnet-5-5, `claude -p`, one tiny ticket, numbers in the proof file `pstack-token-test.txt`)

| Run | Total tokens | Cost (USD) |
|---|---|---|
| Without pstack, cold cache | 76,638 | 0.0649 |
| pstack installed, plain prompt | 77,018 | 0.0658 |
| pstack installed, `/poteto-mode` | 93,751 | 0.0818 |

Two reruns of each warm pair gave 76.7k vs 93.9k tokens and 0.026 vs 0.030 USD (about +12% to +14% cost). Using `/poteto-mode` adds about 22% tokens, and the cold pair adds 26% cost. On this trivial ticket pstack itself said it skipped its playbooks, so a real ticket will cost more.

## Decision

- pstack is **not** enabled for builders by default and is **not** committed to the repo. The rule was a limit of 25% over the baseline, and the cold pair is over it.
- Merely having the skills installed costs about 0.5% more tokens. If the owner wants them later, install them project-scoped only: `npx skills add backnotprop/pstack --skill '*' -a claude-code --copy` inside the Falah folder. Never `-g`. Do not run `/setup-pstack`, because it writes `~/.claude/rules`, which is shared with other Bots.
- Use a pstack skill on one ticket only where the playbook requires it: `/tdd` for bugs, `/interrogate` for red-lane PRs and release requests. Measure the first real ticket with and without, then revisit.

## Model tiers (PLAYBOOK 13.2, confirmed on the Bot's computer, full names only)

- Small: `claude-haiku-5-5` (tested on the Bot's computer on 5 Dec 2026; the alias `haiku` is wrong here).
- Medium (default builder): `claude-sonnet-5-5`.
- Large (plan, red-lane review, release review): `claude-opus-5-5`.
- The reviewer is never the builder's model.
