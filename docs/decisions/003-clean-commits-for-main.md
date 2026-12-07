# 003: Main receives clean copies of the phase 1 and 2 commits

Date: 5 Dec 2026 (Asia/Karachi). Owner: Muhammad Abdullah.

## Context

The laptop commits `3f68f4e` (phases 1 and 2) and `27a8d34` (handoff note) carry the lines `Co-Authored-By: Claude Opus 5.5` and `Claude-Session: ...`. PLAYBOOK 5.2 and law 7 of AGENTS.md: one author per commit, no co-author lines, because Vercel's free plan has blocked deploys after such lines.

## Options

1. Push the laptop commits as they are. Risk: a blocked deploy on the first release.
2. Land clean copies: two commits with the same trees, same author, the same messages without the trailer lines. The files are identical byte for byte.
3. Pay for the Vercel plan that does not check the author. Costs money.

## Decision

Option 2. The clean commits are `0f09678` (phases 1 and 2) and `e78cfe5` (handoff note) on top of the baseline `6a5bdba`. Their tree hashes equal the laptop trees (`git rev-parse <commit>^{tree}`), so no file differs. The branch `laptop-phase-1-2` stays as a record and must never be merged into main.

## Consequences

S-5 pushes the clean commits, not the laptop ones. No force push is needed because they sit on top of the baseline.
