# 0134: Three risk tiers, and one required check

- **Status:** Implemented (#319)
- **Serves:** Whoever maintains manni; no CUJ directly
- **Depends on:** 0133, which limits whose pull requests the Claude bot may
  approve.
- **Touches:** `.github/CODEOWNERS`, `.github/workflows/all-checks.yml`,
  `scripts/all-checks.mjs` and `test/all-checks.test.ts`.
- **Verdict:** CODEOWNERS lists the High paths, which need the maintainer's
  approval. Everything else merges on the Claude bot's approval. Every pull
  request must pass one new check, `all-checks`, which waits for all the others.
  There is no merge queue.

## Problem

The `main` ruleset required one approval and a code owner's review, but the
repository had no CODEOWNERS file. The second rule therefore did nothing, and
the bot's approval was enough for any change, the release workflow included.

The ruleset required no checks either. Of 25 recent merged pull requests, #263,
#296 and #299 merged with a failing one. A merged `fix:` or `feat:` publishes to
npm.

## Decision

1. **Three tiers, by path.**

   | Tier | Paths | Approval |
   |---|---|---|
   | High | Those in `.github/CODEOWNERS`: CI, release, the gate scripts, the Action, the plugin, published schemas, encryption, process spawning | The bot and the maintainer |
   | Medium | Everything else, `package.json` included | The bot |
   | Low | Docs, proposals, `media/` and tests | The bot |

   Medium and Low need the same approval. The tier tells the reviewer how hard
   to look.
2. **CODEOWNERS has no `*` line.** One would make every pull request High.
3. **One required check.** `all-checks` waits for every check run and commit
   status on the head commit, then fails if any didn't pass. Skipped and neutral
   pass. It also waits for both Claude reviews.
4. **No merge queue.** GitHub offers one only to repositories that an
   organization owns. `release.yml` runs the full test matrix before it
   publishes, so two changes that conflict break `main` but don't ship.
5. **The maintainer's bypass stays.** GitHub lets nobody approve their own pull
   request. A sole maintainer's own High change has no other way in.

The ruleset needs three matching changes, which only the maintainer can make. It
must require `all-checks`, dismiss approvals on a new push, and require resolved
threads.

## Stress test

- **Why not require each check by name?** Some workflows have path filters. A
  required check that never starts blocks the pull request for good.
- **A check that starts late.** The gate passes only after three minutes, and
  only when two polls in a row pass.
- **Two runs of one check.** Editing a title re-runs commitlint, which leaves
  two `lint` results on the commit. Only the newest counts, unless it was skipped.
  Two workflows' checks stay apart even when they share a name.
- **A re-run after a failure.** The gate has already failed by then, so it needs
  a re-run too. Its log says so.
- **A pull request could edit the gate.** It runs from the pull request's own
  branch. The script and the workflow are therefore both High.
- **A Claude outage.** The gate fails when a review does, so nothing merges
  without the bypass. That beats merging with no security review.

## Not doing

- **Requiring an up-to-date branch.** It would cost another CI run of about 20
  minutes each time `main` moves.
- **Making `package.json` High.** Most of its changes are Dependabot's, and
  those already need the maintainer.
