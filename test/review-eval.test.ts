/** Guard for `scripts/review-eval.mjs` and its cases (proposal 0135). */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { type Case, report, scoreCase } from "../scripts/review-eval.mjs";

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
