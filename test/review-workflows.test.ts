/**
 * Guard for the two Claude review workflows (proposal 0133). A workflow has no
 * other test, and each rule here fails quietly: a wrong tool name posts no
 * finding, and a missing guard lets the model approve what it must not.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

interface Step {
  id?: string;
  uses?: string;
  if?: string;
  run?: string;
  with?: Record<string, unknown>;
}
interface Workflow {
  on: { pull_request: { "paths-ignore"?: string[] } };
  jobs: Record<string, { if?: string; permissions: Record<string, string>; steps: Step[] }>;
}

function load(file: string, jobId: string) {
  const wf = parse(readFileSync(`.github/workflows/${file}`, "utf8")) as Workflow;
  const job = wf.jobs[jobId];
  if (!job) throw new Error(`${file} has no job ${jobId}`);
  const claude = job.steps.find((s) => s.uses?.startsWith("anthropics/claude-code-action@"));
  if (!claude) throw new Error(`${file} does not run claude-code-action`);
  return { wf, job, claude, prompt: String(claude.with?.prompt), args: String(claude.with?.claude_args) };
}

const bug = load("claude-pr-review.yml", "review");
const security = load("claude-security-review.yml", "security-review");

describe.each([
  ["bug review", bug],
  ["security review", security],
])("%s", (_name, { job, claude, prompt, args }) => {
  it("names the GitHub MCP server's current review tools", () => {
    for (const tool of [
      "mcp__github__pull_request_read",
      "mcp__github__pull_request_review_write",
      "mcp__github__add_comment_to_pending_review",
    ]) {
      expect(args).toContain(tool);
    }
    expect(prompt + args).not.toMatch(/pending_pull_request_review|get_pull_request_diff/);
  });

  it("never requests changes, which a bot cannot clear later", () => {
    expect(prompt).not.toMatch(/event\s*=\s*REQUEST_CHANGES/);
  });

  it("reviews Promptless and agent PRs, without feeding bot chatter back in", () => {
    expect(claude.with?.allowed_bots).toBe("promptless[bot],claude[bot]");
    expect(String(claude.with?.exclude_comments_by_actor)).toContain("claude[bot]");
    expect(String(claude.with?.exclude_comments_by_actor)).toContain("github-actions[bot]");
  });

  it("skips forks and drafts, and cannot write to the repository", () => {
    expect(job.if).toContain("head.repo.full_name == github.repository");
    expect(job.if).toContain("!github.event.pull_request.draft");
    expect(job.permissions.contents).toBe("read");
  });

  it("keeps PR text out of every shell step", () => {
    for (const step of job.steps) {
      expect(step.run ?? "").not.toMatch(/pull_request\.(title|body)|head\.ref/);
    }
  });
});

describe("bug review rules", () => {
  it("reads REVIEW.md and still checks the acceptance checklist", () => {
    expect(bug.prompt).toContain("REVIEW.md");
    expect(bug.prompt).toContain("Acceptance checklist");
  });

  it("uses every output of the context step, which runs first", () => {
    const ctx = bug.job.steps.findIndex((s) => s.id === "ctx");
    expect(bug.job.steps[ctx]?.run).toContain("scripts/review-context.mjs");
    expect(ctx).toBeLessThan(bug.job.steps.indexOf(bug.claude));
    for (const out of ["round", "last_sha", "effort", "findings_file", "approve_allowed"]) {
      expect(bug.prompt).toContain(`steps.ctx.outputs.${out}`);
    }
    expect(bug.args).toContain("steps.ctx.outputs.model");
  });

  it("dismisses an approval the context step did not allow, whatever the model did", () => {
    // PR text can steer the model, so the prompt is not the boundary.
    const guard = bug.job.steps.findIndex((s) => s.id === "approval-guard");
    expect(guard).toBeGreaterThan(bug.job.steps.indexOf(bug.claude));
    expect(bug.job.steps[guard]?.if).toBe("always() && steps.ctx.outputs.approve_allowed != 'true'");
    expect(bug.job.steps[guard]?.run).toContain("/dismissals");
  });

  it("tags @Promptless only for Important findings, so nits cannot loop", () => {
    expect(bug.prompt).toMatch(/at least one \*\*Important\*\* finding[^.]*`@Promptless`/);
    expect(bug.prompt).toMatch(/round 4[^.]*never tag `@Promptless`/);
  });
});

describe("security review rules", () => {
  it("skips prose-only PRs, but not the code and schemas under docs/, and never approves", () => {
    expect(security.wf.on.pull_request["paths-ignore"]).toEqual(["**/*.md", "**/*.mdx"]);
    expect(security.prompt).toContain("Never approve");
  });
});
