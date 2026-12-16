/** Guard for `scripts/review-eval.mjs` and its cases (proposal 0135). */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { type Case, type Result, report, scoreCase } from "../scripts/review-eval.mjs";

const bug = { id: "a", bug: { path: "src/x.ts", lines: [10, 12] as [number, number] } };
const clean = { id: "c", bug: null };

describe("scoreCase", () => {
  it("hits within 3 lines of the bug", () => {
    for (const line of [7, 11, 15]) {
      expect(scoreCase(bug, [{ path: "src/x.ts", line }])).toEqual({ id: "a", ran: true, hit: true, falsePositives: 0 });
    }
  });

  it("counts a finding anywhere else as a false positive", () => {
    const elsewhere = [
      { path: "src/x.ts", line: 16 },
      { path: "src/y.ts", line: 11 },
    ];
    expect(scoreCase(bug, elsewhere)).toMatchObject({ hit: false, falsePositives: 2 });
    expect(scoreCase(clean, elsewhere)).toMatchObject({ hit: null, falsePositives: 2 });
  });
});

it("keeps each case's model and findings, so a near miss can be told from a real one", () => {
  const dir = mkdtempSync(join(tmpdir(), "review-eval-"));
  try {
    const [cases, findingsFile] = [join(dir, "cases.json"), join(dir, "findings.json")];
    const findings = [{ path: "src/x.ts", line: 40, summary: "near miss" }];
    writeFileSync(cases, JSON.stringify([bug]));
    writeFileSync(findingsFile, JSON.stringify(findings));
    const args = ["scripts/review-eval.mjs", "score", cases, "a", findingsFile, "some-model"];
    const score = (agents = "success") =>
      JSON.parse(execFileSync(process.execPath, [...args, agents], { encoding: "utf8" })) as Result;
    expect(score()).toEqual({ id: "a", ran: true, hit: false, falsePositives: 1, model: "some-model", findings });
    // A review that skipped its method says nothing about it, so it has no score.
    for (const agents of ["skipped", "cancelled", ""]) {
      expect(score(agents), agents).toEqual({ id: "a", ran: false, hit: null, falsePositives: 0, model: "some-model", findings });
    }
    expect(score("failure")).toMatchObject({ ran: false, findings, skippedAgents: true });
    expect(report([score("failure")])).toContain("| a | skipped its subagents | - |");
    // The model writes this file. One bad case must not break the whole report.
    for (const bad of ["", "Found nothing.", "{}"]) {
      writeFileSync(findingsFile, bad);
      expect(score(), bad).toMatchObject({ ran: false, findings: null });
    }
    rmSync(findingsFile);
    expect(score()).toMatchObject({ ran: false, findings: null });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

describe("review-eval.yml", () => {
  const text = readFileSync(".github/workflows/review-eval.yml", "utf8");
  const workflow = parse(text) as {
    on: { workflow_dispatch: { inputs: { model: { default?: string; required?: boolean } } } };
    jobs: {
      eval: {
        "timeout-minutes": number;
        steps: {
          id?: string;
          name?: string;
          run?: string;
          env?: Record<string, string>;
          uses?: string;
          with?: Record<string, string>;
          "continue-on-error"?: boolean;
          "timeout-minutes"?: number;
        }[];
      };
    };
  };
  const claude = workflow.jobs.eval.steps.find((s) => s.uses?.startsWith("anthropics/claude-code-action@"));

  it("uses the live reviewer's model unless one is given", () => {
    expect(claude?.with?.claude_args).toContain("--model ${{ steps.case.outputs.model }}");
    expect(workflow.on.workflow_dispatch.inputs.model.default).toBeUndefined();
    expect(workflow.jobs.eval.steps.find((s) => s.id === "case")?.run).toContain('MODEL=$(node "$EVAL/review-context.mjs" model)');
  });

  it("checks that the reviewer launched its subagents, before scoring it", () => {
    const steps = workflow.jobs.eval.steps;
    const check = steps.findIndex((s) => s.id === "agents");
    const score = steps.findIndex((s) => s.name === "Score");
    expect(claude?.id).toBe("claude");
    expect(check).toBeGreaterThan(steps.findIndex((s) => s.id === "claude"));
    expect(score).toBeGreaterThan(check);
    expect(steps[check]?.run).toContain('review-context.mjs" agents "$LOG" standard "$EVAL/findings.json"');
    expect(steps[score]?.env?.AGENTS).toBe("${{ steps.agents.outcome }}");
    expect(steps[score]?.run).toContain('"$MODEL" "$AGENTS"');
  });

  it("can't block a merge, though all-checks counts its jobs", () => {
    // A failed case reads "did not run". The step stops before the job's own
    // timeout, which would report the job as cancelled.
    expect(claude?.["continue-on-error"]).toBe(true);
    expect(claude?.["timeout-minutes"]).toBeLessThan(workflow.jobs.eval["timeout-minutes"]);
    expect(workflow.jobs.eval.steps.find((s) => s.id === "agents")?.["continue-on-error"]).toBe(true);
  });

  it("gives the reviewer no shell, which could read the fix from git", () => {
    expect(claude?.with?.claude_args).toMatch(/--disallowedTools "Bash,WebFetch,WebSearch"/);
    expect(claude?.with?.claude_args).not.toContain("Bash(");
  });
});

describe("report", () => {
  it("scores only the cases that hold a bug", () => {
    const text = report([scoreCase(bug, [{ path: "src/x.ts", line: 10 }]), scoreCase(clean, [])]);
    expect(text).toContain("found 1 of 1 bugs, 0 false positives");
    expect(text).not.toContain("did not run");
  });

  it("says so when a case did not run, rather than scoring it as a miss", () => {
    // The action skips itself, and passes, on a PR that edits this workflow.
    const text = report([scoreCase(bug, null)]);
    expect(text).toContain("found 0 of 0 bugs");
    expect(text).toContain("1 of 1 cases did not run");
    expect(report([])).toContain("no case produced a result");
  });
});

it("has well-formed cases, some with no bug", () => {
  const cases = JSON.parse(readFileSync("test/review-evals/cases.json", "utf8")) as Case[];
  expect(new Set(cases.map((c) => c.id)).size).toBe(cases.length);
  for (const c of cases) {
    expect(c.base).toMatch(/^[0-9a-f]{40}$/);
    expect(c.head).toMatch(/^[0-9a-f]{40}$/);
    // The id reaches a shell and a file name.
    expect(c.id).toMatch(/^[a-z0-9-]+$/);
    if (c.bug) expect(c.bug.lines[0]).toBeLessThanOrEqual(c.bug.lines[1]);
  }
  expect(cases.some((c) => c.bug)).toBe(true);
  expect(cases.some((c) => !c.bug)).toBe(true);
});
