# Status

## Now

- Setup S-8 (unit, end-to-end, PWA, accessibility, performance and console gates) and S-9 (copy lock, religious lock, visual goldens) are built on their branches.

### Pending the owner

- Confirm the religious inventory in `locks/religious.lock.json` and `content/REGISTER.md` (470 items, all status pending) and the unresolved list in the lock file.
- Look at the candidate screenshots in `tests/visual/__screenshots__/` and list approved screens in `tests/visual/APPROVED.md` (name and date). Until then CI compares none.
- Scholar review of every item in `content/REGISTER.md` (reviewer and date are blank).

## Next

## Blocked

## Open owner decisions

1. Real sign-in method (email code is the recommended one). It blocks the first production release.
2. Repo name under `askmabdullah`.
3. Prototype-sounding copy that is still in the app.
4. Size of the country list (12 today).
5. 2FA on Vercel and GitHub.
6. Does the religious content need the scholar's sign-off before the first public release?
7. How the owner opens staging on his phone as a home-screen app (Vercel puts a login wall on preview links).
8. Stay on the free Vercel plan or move to the paid one.

## Weekly scorecard

| Week | First-pass green rate | Avg rounds per ticket | PRs merged | Releases | Rollbacks | Bugs after release | Usage by tier | CI time used |
|------|-----------------------|-----------------------|------------|----------|-----------|--------------------|---------------|--------------|
|      |                       |                       |            |          |           |                    |               |              |
