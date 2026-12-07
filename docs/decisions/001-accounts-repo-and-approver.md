# 001: Accounts, repo visibility and approver

Date: 5 Dec 2026 (Asia/Karachi). Owner: Muhammad Abdullah. Status: decided, approver part pending confirmation.

## Context

Falah is the owner's personal project. PLAYBOOK law 6 says personal accounts only. During setup three choices came up: which Claude account runs the builders, whether the repo is private or public, and who approves releases.

## Options and decisions

1. **Claude Code account on the Bot's computer.** The account signed in there is `waniletechnologies@gmail.com`. It is the only account the owner had ready. On 5 Dec 2026 the owner decided that this account counts as personal for Falah. It is used only to run coding sessions. It holds no access to the repo, Vercel or any other service. The sign-in lapses on 2 Jan 2027, so the owner must sign in again before that date.
2. **Repo name and visibility.** The repo is `askmabdullah/falah-app`. The owner made it public on 5 Dec 2026 instead of buying GitHub Pro, because branch rules on a public repo are free. The owner knows it can go private later. On a private repo the branch rules need GitHub Pro (about 4 USD a month), so going private later also means buying Pro that day. A public repo means all code and history are visible to anyone. History was checked on 5 Dec 2026 and holds no key, no `.env` and no handoff folder. Law 7 applies even more now: no secret may ever be committed. CI runs on pull requests from forks too, with a read-only token and no secrets. The owner should set "Require approval for first-time contributors" in the repo's Actions settings.
3. **Approver account.** A new free GitHub account, separate from `askmabdullah`, used only by the owner on his phone, with its own email (not the Wanile email). This is the owner's pick, pending his confirmation. It is to be created on 6 Dec 2026. Until it exists, `CODEOWNERS` keeps the placeholder `@APPROVER_GITHUB_USERNAME` and no release can be approved.

## Consequences

- Cost today: zero. Cost if the repo goes private: GitHub Pro.
- The Claude account name must never appear in commits or PR text as a person. Builders are named by model only.
- Phase 1 and 2 commits written on the laptop carry `Co-Authored-By` and `Claude-Session` lines. Vercel's free plan has blocked deploys for such commits (PLAYBOOK 5.2). Main therefore receives clean copies with identical trees and no trailers (see decision 003).

Owner approval: given in chat on 5 Dec 2026 for points 1 and 2; point 3 awaits his confirmation.

## Addendum 5 Dec 2026, unverified items

- (a) UNVERIFIED: whether Vercel Hobby's "only the account owner's commits deploy" rule applies to a public GitHub repo. The owner checks on the first PR (owner-morning-steps section B).
- (b) The Claude sign-in on `waniletechnologies@gmail.com` may lapse on 2 Jan 2027. The builder cannot run after that until a new sign-in. The owner must renew before then.
- (c) The approver account is the owner's pick pending confirmation and is created on 6 Dec 2026. `CODEOWNERS` keeps the placeholder `@APPROVER_GITHUB_USERNAME` until then, so code-owner review protects nothing until it is replaced.
