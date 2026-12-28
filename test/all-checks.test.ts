/**
 * Guard for the `all-checks` gate (proposal 0134). Most PRs merge on the Claude
 * bot's approval, so this check is what holds them to every CI result.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { evaluate } from "../scripts/all-checks.mjs";

let id = 0;
const done = (name: string, conclusion: string) => ({ id: ++id, name, status: "completed", conclusion });
const open = (name: string, status = "in_progress") => ({ id: ++id, name, status, conclusion: null });

describe("evaluate", () => {
  it("passes when every other check succeeded, was skipped, or was neutral", () => {
    const runs = [done("lint", "success"), done("deploy", "skipped"), done("ext", "neutral")];
    expect(evaluate(runs, [{ context: "ext", state: "success" }]).state).toBe("pass");
  });

  it.each(["failure", "cancelled", "timed_out", "action_required", "startup_failure", "stale"])(
    "fails on a check that ended %s, even while others run",
    (conclusion) => {
      expect(evaluate([open("lint"), done("vale", conclusion)])).toMatchObject({
        state: "fail",
        failing: [`vale (${conclusion})`],
      });
    },
  );

  it.each(["failure", "error"])("fails on a commit status of %s", (state) => {
    expect(evaluate([done("lint", "success")], [{ context: "ext", state }]).state).toBe("fail");
  });

  it("waits while a check or status is open", () => {
    expect(evaluate([done("lint", "success"), open("build", "queued")]).state).toBe("pending");
    expect(evaluate([done("lint", "success")], [{ context: "ext", state: "pending" }]).state).toBe("pending");
  });

  it("waits, not passes, when nothing but itself has reported", () => {
    expect(evaluate([]).state).toBe("pending");
    expect(evaluate([open("all-checks")]).state).toBe("pending");
  });

  it("ignores itself, but waits on the Claude reviews", () => {
    const ci = done("lint", "success");
    expect(evaluate([ci, open("all-checks")]).state).toBe("pass");
    expect(evaluate([ci, open("security-review")]).state).toBe("pending");
    // `review` fails when it can't dismiss an approval the bot must not give.
    expect(evaluate([ci, done("review", "failure")]).state).toBe("fail");
  });

  it("judges only the newest run of a name", () => {
    // Editing a PR title re-runs commitlint, which leaves two `lint` runs.
    const older = { ...done("lint", "failure"), id: 1, started_at: "2026-12-01T10:00:00Z" };
    const newer = { ...done("lint", "success"), id: 2, started_at: "2026-12-01T10:01:00Z" };
    expect(evaluate([older, newer]).state).toBe("pass");
    expect(evaluate([newer, older]).state).toBe("pass");
    expect(evaluate([{ ...older, conclusion: "success" }, { ...newer, conclusion: "failure" }]).state).toBe("fail");
  });

  it("keeps a failure that a same-named check or a skipped re-run would hide", () => {
    const failed = { ...done("build", "failure"), workflow: 1, check_suite: { id: 10 }, started_at: "2026-12-01T10:00:00Z" };
    const later = { ...done("build", "success"), check_suite: { id: 20 }, started_at: "2026-12-01T10:05:00Z" };
    // Another workflow's job of the same name.
    expect(evaluate([failed, { ...later, workflow: 2 }]).state).toBe("fail");
    // The same workflow, whose re-run skipped the job.
    expect(evaluate([failed, { ...later, workflow: 1, conclusion: "skipped" }]).state).toBe("fail");
    // One run that reports the name twice.
    expect(evaluate([failed, { ...later, workflow: 1, check_suite: { id: 10 } }]).state).toBe("fail");
  });

  it("passes when every check was skipped", () => {
    expect(evaluate([done("docs", "skipped")]).state).toBe("pass");
  });
});

describe("the gate's files", () => {
  it("reports a check named all-checks on every push, with read access only", () => {
    const wf = parse(readFileSync(".github/workflows/all-checks.yml", "utf8")) as {
      on: { pull_request: { paths?: string[] } };
      permissions: Record<string, string>;
      jobs: Record<string, { name?: string; steps: { run?: string }[] }>;
    };
    // The ruleset requires the check by this name. A paths filter would leave
    // it unreported on some PRs, which would block them for good.
    expect(wf.jobs["all-checks"]?.name).toBeUndefined();
    expect(wf.on.pull_request.paths).toBeUndefined();
    expect(wf.jobs["all-checks"]?.steps.at(-1)?.run).toContain("scripts/all-checks.mjs");
    expect(wf.permissions).toEqual({ checks: "read", statuses: "read", actions: "read", contents: "read" });
  });

  it("gives CODEOWNERS no catch-all, and protects the gate itself", () => {
    const paths = readFileSync(".github/CODEOWNERS", "utf8")
      .split(/\r?\n/)
      .filter((l) => l && !l.startsWith("#"))
      .map((l) => l.split(/\s+/)[0]);
    // A `*` line would make every PR High.
    expect(paths).not.toContain("*");
    for (const p of [
      "/.github/workflows/",
      "/.github/CODEOWNERS",
      "/scripts/review-context.mjs",
      "/scripts/all-checks.mjs",
    ]) {
      expect(paths).toContain(p);
    }
  });
});
