/**
 * Guard for the Claude review workflow (proposal 0133). A workflow has no
 * other test, and each rule here fails quietly: a wrong tool name posts no
 * finding, and a missing guard lets the model approve what it must not.
 */
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";

interface Step {
  id?: string;
  uses?: string;
  if?: string;
  run?: string;
  env?: Record<string, string>;
  with?: Record<string, unknown>;
}
interface Workflow {
  jobs: Record<string, { if?: string; needs?: string; permissions: Record<string, string>; steps: Step[] }>;
}

const workflow = parse(readFileSync(".github/workflows/claude-pr-review.yml", "utf8")) as Workflow;

function load(jobId: string) {
  const job = workflow.jobs[jobId];
  if (!job) throw new Error(`no job ${jobId}`);
  const claude = job.steps.find((s) => s.uses?.startsWith("anthropics/claude-code-action@"));
  if (!claude) throw new Error(`${jobId} does not run claude-code-action`);
  return { job, claude, prompt: String(claude.with?.prompt), args: String(claude.with?.claude_args) };
}

const bug = load("review");
const security = load("security-review");

describe.each([
  ["bug review", bug],
  ["security review", security],
])("%s", (_name, { job, claude, prompt, args }) => {
  it("uses the tool names of the GitHub server the action starts", () => {
    // A name that server doesn't have is refused, the run still passes, and
    // nothing posts. Its pending-review tools fail from the second review on.
    for (const tool of [
      "mcp__github_inline_comment__create_inline_comment",
      "mcp__github__create_and_submit_pull_request_review",
    ]) {
      expect(args).toContain(tool);
      expect(prompt).toContain(tool);
    }
    expect(prompt + args).not.toMatch(/pending_review|pull_request_review_write|pull_request_read/);
  });

  it("takes its model from the paths the PR touches", () => {
    expect(args).toMatch(/--model \$\{\{ steps\.ctx\.outputs\.model \}\}/);
  });

  it("fails when Claude ran but posted nothing", () => {
    const last = job.steps.at(-1);
    expect(last?.if).toBe("steps.claude.outputs.execution_file != ''");
    expect(last?.run).toContain("review-context.mjs\" posted");
    expect(claude.id).toBe("claude");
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
    for (const out of ["round", "last_sha", "effort", "findings_file", "approve_allowed", "open_findings"]) {
      expect(bug.prompt).toContain(`steps.ctx.outputs.${out}`);
    }
  });

  it("dismisses an approval the context step did not allow, whatever the model did", () => {
    // PR text can steer the model, so the prompt is not the boundary.
    const guard = bug.job.steps.findIndex((s) => s.id === "approval-guard");
    expect(guard).toBeGreaterThan(bug.job.steps.indexOf(bug.claude));
    expect(bug.job.steps[guard]?.if).toBe(
      "always() && (steps.ctx.outputs.approve_allowed != 'true' || steps.agents.outcome != 'success')",
    );
    expect(bug.job.steps[guard]?.run).toContain("/dismissals");
  });

  it("fails, and loses its approval, when it skipped its subagents", () => {
    const at = (id: string) => bug.job.steps.findIndex((s) => s.id === id);
    const check = bug.job.steps[at("agents")];
    // It runs even when the review failed, which may have approved first.
    expect(check?.if).toBe("${{ !cancelled() && steps.claude.outputs.execution_file != '' }}");
    expect(check?.run).toContain('review-context.mjs" agents "$LOG" "$EFFORT"');
    expect(check?.env?.EFFORT).toBe("${{ steps.ctx.outputs.effort }}");
    expect(at("agents")).toBeGreaterThan(at("claude"));
    expect(at("approval-guard")).toBeGreaterThan(at("agents"));
  });

  it("can tell which commits had a passing review, and reviews everything when none did", () => {
    expect(bug.job.permissions.checks).toBe("read");
    expect(bug.prompt).toMatch(/If LAST REVIEWED COMMIT is empty[^.]*review the whole diff/);
  });

  it("is the only job named review, because the context looks its check up by name", () => {
    for (const file of readdirSync(".github/workflows")) {
      const { jobs } = parse(readFileSync(`.github/workflows/${file}`, "utf8")) as Workflow;
      if (file !== "claude-pr-review.yml") expect(Object.keys(jobs), file).not.toContain("review");
    }
  });

  it("tags @Promptless only for Important findings, so nits cannot loop", () => {
    expect(bug.prompt).toMatch(/at least one \*\*Important\*\* finding[^.]*`@Promptless`/);
    expect(bug.prompt).toMatch(/round 4[^.]*never tag `@Promptless`/);
  });
});

describe("security review rules", () => {
  it("finishes before the bug review, which can approve", () => {
    expect(bug.job.needs).toBe("security-review");
    expect(bug.job.if).toContain("!cancelled()");
    expect(bug.job.steps.find((s) => s.id === "ctx")?.env?.SECURITY_RESULT).toContain("needs.security-review.result");
  });

  it("skips Markdown-only PRs, and never approves", () => {
    expect(security.claude.if).toContain("effort != 'light'");
    expect(security.prompt).toContain("Never approve");
  });
});
