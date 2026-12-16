# 0137: Use one model for every review

- **Status:** Implemented (#321)
- **Serves:** Whoever maintains manni; no CUJ directly
- **Supersedes:** 0133 in part (decision 10, the paths pick the model) and 0135
  in part (decision 5, each case runs on its paths' model).
- **Touches:** `scripts/review-context.mjs`, its tests, and `review-eval.yml`.
- **Verdict:** The bug review, the security review and the eval all use Opus 5.5.
  The sensitive paths still set the effort.

## Problem

Proposal 0133 gave Opus 5.5 to pull requests that touch a sensitive path, and
Sonnet 5.5 to the rest. `doc-detective/doc-detective` split them the same way. On
its eval, Sonnet launched every subagent and found two of eight bugs. Opus had
found four, with an earlier prompt.

The bot's approval can merge a pull request that touches no High path. So the
weaker model was reading many of the changes that no person has to read.

## Decision

1. **Every review uses Opus 5.5.** `REVIEW_MODEL` in `scripts/review-context.mjs`
   names it, and the workflows read it from there.
2. **The eval uses the same model.** A run started by hand can still pick
   another, to compare two.
3. **The sensitive paths stay.** They still decide which pull requests get a deep
   review.

## Stress test

- **The evidence is thin.** Each score is one run over eight bugs, from another
  repository, and the prompts differed. Part of the gap could be chance. manni's
  own eval can test it, by running the cases on each model.
- **It costs more.** In those runs Opus cost about 3.5 times as much as Sonnet.
  About a third of manni's pull requests used Sonnet under 0133, so only those
  get dearer.
