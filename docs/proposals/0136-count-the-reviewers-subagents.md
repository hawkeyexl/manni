# 0136: Count the reviewer's subagents

- **Status:** Implemented (#321)
- **Serves:** Whoever maintains manni; no CUJ directly
- **Extends:** 0133, which set the review method, and 0135, which scores it.
- **Touches:** `scripts/review-context.mjs`, `scripts/review-eval.mjs`, their
  tests, and the `claude-pr-review.yml` and `review-eval.yml` workflows.
- **Verdict:** A step after the review counts the subagents it launched. Too few
  fails the review and dismisses its approval. The next review then covers the
  same changes again.

## Problem

Proposal 0133 has three or four finder agents read the diff, and other agents
confirm what they find. Only the prompt asked for that. A model can read the diff
itself, launch nothing, and post a clean review or an approval. That looks the
same as a review that followed the method, and it can merge a pull request.

## Decision

1. **A step counts the launches.** It reads the action's log. A standard review
   needs three agents, and a deep one four. Once there is a finding, a standard
   review needs one more and a deep one three more. A light review needs none.
2. **A launch counts only if the reviewer made it and it returned.** Refused and
   failed calls don't count, and neither do calls a subagent made.
3. **Too few fails the job and dismisses the approval.** The failed job also
   fails `all-checks`.
4. **The next review starts from the last commit whose review passed.** Otherwise
   a push after a rejected review would leave the earlier changes unreviewed. If
   none passed, it reads the whole diff.
5. **The eval runs the same check.** It doesn't score a review that skipped its
   agents. The report says which cases did. The eval's job still passes, because
   `all-checks` counts it and an eval must not block a merge.

## Stress test

- **A failed lookup can't skip a review.** If GitHub doesn't say whether an
  earlier review passed, the commit counts as not reviewed. The next diff is
  wider than it needs to be.
- **The lookup goes by the job's name, `review`.** A job with that name in another
  workflow could pass for it, so a test forbids one.
- **The eval's model may write a findings file that isn't a list.** The case then
  reads "did not run", not "skipped its subagents".
- **It counts agents, not what they did.** A finder launched twice can pass for a
  verifier. Match on the agents' descriptions if that happens.

## Not doing

- **Checking the security review.** It is one pass by design, with no subagents.
