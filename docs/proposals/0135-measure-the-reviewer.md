# 0135: Measure the reviewer, and test it on past bugs

- **Status:** Implemented (#320); superseded in part by [0137](0137-one-model-for-every-review.md)
- **Serves:** Whoever maintains manni; no CUJ directly
- **Depends on:** 0133, which wrote the review rules, and 0134, which lets most
  pull requests merge on the bot's approval.
- **Touches:** `scripts/review-metrics.mjs`, `scripts/review-eval.mjs`, their
  workflows and tests, and `test/review-evals/cases.json`.
- **Verdict:** A weekly report shows how the review process is doing. An eval
  runs the reviewer on six past pull requests that shipped a bug, and two that
  didn't. It runs when the review rules change.

## Problem

Proposal 0134 trusts the bot with most merges. Nothing showed whether that trust
was earned. Nobody could tell whether an edit to the review rules made the
reviewer better or worse.

## Decision

1. **A weekly report.** It gives human approvals per pull request, bot rounds,
   hours from open to merge, and reverts on `main`. It goes in the run's summary.
   Reverts are the guardrail. If they climb, move paths to High.
2. **Authors say what happened to each finding.** They reply `outcome: fixed`,
   `wrong`, `intentional` or `didn't matter` before resolving a thread. The report
   counts these, and quotes each finding marked wrong.
3. **An eval set from this repository's own bugs.** Each case names the pull
   request that introduced a bug, its commits, and the lines at fault. A finding
   within three lines of them is a hit. Anything else is a false positive, as is
   any finding on a clean case.
4. **The eval runs when the rules do.** That means a change to `REVIEW.md`, the
   cases, the script that picks the model, or the eval itself.
5. **Each case runs on the model its live review would use.** Proposal 0133
   picks that from the paths. A run started by hand can put every case on one
   model instead, to compare two.
6. **Each result keeps its model and findings.** Counts alone can't tell a near
   miss from a real one.
7. **A bug that gets past review becomes a case.** The fix adds it.

## Stress test

- **A run that didn't happen looks like a miss.** The Claude action skips itself,
  and passes, on a pull request that edits its workflow. In
  `doc-detective/doc-detective` that reported zero of eight bugs found when no
  case had run. Here a case with no findings file says "did not run", and the
  report says it isn't a score.
- **The history holds the answers.** Claude Code runs read-only commands such as
  `git log` without permission. So the reviewer gets the diff as a file, and no
  shell or web access.
- **A false positive may be a real bug.** The score can't tell. Compare runs with
  each other, and don't read one number alone.
- **Six bugs are few.** One case moves the result a lot, and a model's answer
  varies between runs. The set should grow with each missed bug.

## Not doing

- **Failing a pull request on its score.** The set is too small for a threshold.
- **Evaluating the workflow's own prompt.** The eval has its own copy of the
  review method, so it tests `REVIEW.md` and the model. A change to the prompt in
  `claude-pr-review.yml` needs the same edit there.
