# 0133: Review pull requests by round, effort and evidence

- **Status:** Implemented (#318); superseded in part by [0137](0137-one-model-for-every-review.md)
- **Serves:** Whoever maintains manni; no CUJ directly
- **Touches:** `REVIEW.md`, `.github/workflows/claude-pr-review.yml`,
  `scripts/review-context.mjs`, `test/review-context.test.ts`,
  `test/review-workflows.test.ts`, the pull request template and `CLAUDE.md`.
- **Verdict:** The Claude review stays the reviewer. It now reads its rules
  from `REVIEW.md` and knows which round it is on. It spends effort by what the
  diff touches, and posts a finding only when a second agent confirms it. It
  never requests changes. It approves only a maintainer's own pull request, and
  a step after the review enforces that. Security gets a review of its own.

## Problem

manni has one maintainer, so the Claude review is the only second reader most
pull requests get. It had four weaknesses.

- **It approved almost every push.** #317 ran eight rounds and #315 seven.
- **Its findings were mostly nits.** Trailing newlines came up on three rounds
  of #317. Others restated what Vale had already reported.
- **It had no memory.** Each push was reviewed from the start.
- **Nothing limited its approval.** The bot could approve any pull request it
  reviewed, including one that a bot opened. PR text can steer a model, so a
  rule that exists only in the prompt isn't a boundary.

## Decision

1. **The rules live in `REVIEW.md`.** It says what failure looks like in each
   area, what to skip, how to tag a finding, and how to write the summary. A
   person can use the same file. At most three nits go in a review.
2. **A script computes the context.** `scripts/review-context.mjs` reads the
   pull request and reports the round, the last reviewed commit, the earlier
   findings, the effort, and whether the bot may approve.
3. **Effort follows the diff.** Prose alone gets one pass. Ordinary code gets
   three finder agents and one verifier. A sensitive path gets four finders and
   three verifiers. A finding posts only when most verifiers confirm it.
4. **Later rounds read only the new diff.** From round 4 the bot posts only
   Important findings and asks the author to reconsider the approach.
5. **The bot never requests changes.** A bot can't reliably clear that state.
   Each finding is a review thread instead, and an open thread holds the merge.
6. **The bot approves only a maintainer's own pull request.** A bot's pull
   request, such as one from Promptless or Dependabot, needs the maintainer. So
   does an outside contributor's. After the review, a step dismisses any
   approval the script didn't allow.
7. **Security is a separate review, and runs first.** It posts threads tagged
   **Security** and never approves. If it fails, the bug review can't approve. It
   skips changes to Markdown alone.
8. **A review that doesn't post fails its job.** The Claude action passes even
   when every attempt to post was refused.
9. **The acceptance checklist check stays.** An unmet item is Important.
10. **The paths pick the model.** If a pull request touches a sensitive path,
    both reviews use Opus 5.5. Otherwise both use Sonnet 5.5. The list is `DEEP`
    in `scripts/review-context.mjs`. It holds every path that needs a code
    owner, and a test keeps it that way. It also holds the code that writes to
    a user's files, runs other programs, calls models, handles keys or defines
    the config. Of the 233 pull requests merged so far, about two thirds touch
    one.

## Stress test

- **A dismissed approval still counts as a round.** The ruleset is to dismiss
  approvals on push, which turns `APPROVED` into `DISMISSED`. Skipping those
  would reset the round cap on every push.
- **The same setup failed in another repository.** In
  `doc-detective/doc-detective`, 11 runs passed without posting. The workflow
  named tools that the action's own GitHub server doesn't have. This one uses that
  server's names, and posts each finding as it goes instead of in a pending
  review. Decision 8 catches the next such failure.
- **A failed read can't grant an approval.** If the script fails, its output is
  empty, and empty means not allowed. The dismissal step runs even then.
- **Promptless could loop.** It answers a mention with a push, and a push starts
  a review. So the bot mentions it only for an Important finding, and never from
  round 4.
- **The review can't run on this change.** The Claude action refuses a pull
  request that edits its own workflow file. The maintainer merges those.

## Not doing

- **Reviewing fork and Dependabot pull requests.** They get no secrets, and
  giving them any would let untrusted code read a token.
- **A nightly review of older code.** It spends tokens every night. Revisit it
  once there are numbers on what the pull request review misses.
