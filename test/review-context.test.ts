/**
 * Guard for `scripts/review-context.mjs` (proposal 0133), which tells the PR
 * reviewer its round, its effort, what it already said, and whether it may
 * approve. That last answer decides whether a PR can merge with no person.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canApprove, missingAgents, openFindings, priorFindings, reviewEffort, reviewModel, reviewRound, wasPosted } from "../scripts/review-context.mjs";

const BOT = "claude[bot]";
const review = (login: string, commit_id: string, state = "COMMENTED", body = "1 Nit") => ({
  user: { login },
  commit_id,
  state,
  body,
});

describe("reviewRound", () => {
  it("is round 1 with no commit when the bot has not reviewed", () => {
    expect(reviewRound([review("hawkeyexl", "a1")])).toEqual({ round: 1, lastSha: "" });
  });

  it("counts only the bot's submitted reviews", () => {
    const reviews = [review(BOT, "a1"), review("hawkeyexl", "a2"), review(BOT, "b2"), review(BOT, "c3", "PENDING")];
    expect(reviewRound(reviews)).toEqual({ round: 3, lastSha: "b2" });
  });

  it("skips security summaries, and the empty review GitHub wraps around each inline comment", () => {
    const reviews = [review(BOT, "a1", "COMMENTED", "No security findings"), review(BOT, "a1", "COMMENTED", ""), review(BOT, "a1")];
    expect(reviewRound(reviews)).toEqual({ round: 2, lastSha: "a1" });
  });

  it("counts an approval that a later push dismissed", () => {
    // The ruleset dismisses approvals on push, which turns APPROVED into
    // DISMISSED. Skipping those would reset the round cap on every push.
    expect(reviewRound([review(BOT, "a1"), review(BOT, "b2", "DISMISSED")])).toEqual({ round: 3, lastSha: "b2" });
  });

  it("starts from the last commit whose review passed, so a rejected review is redone", () => {
    const reviews = [review(BOT, "a1"), review(BOT, "b2"), review(BOT, "c3")];
    expect(reviewRound(reviews, (sha) => sha === "a1")).toEqual({ round: 4, lastSha: "a1" });
    expect(reviewRound(reviews, () => false)).toEqual({ round: 4, lastSha: "" });
  });
});

describe("reviewEffort", () => {
  it.each([
    [["docs/src/content/docs/index.mdx", "README.md"], "light"],
    [["src/a11y/core/analyzer.ts", "src/graph/core/derive.ts", "test/x.test.ts"], "standard"],
    // A lookup that failed must not shrink the review.
    [[], "standard"],
  ])("%j is %s", (files, effort) => {
    expect(reviewEffort(files)).toBe(effort);
  });

  it.each([
    ".github/workflows/release.yml",
    ".releaserc.json",
    "action.yml",
    "plugin/manni/hooks/hooks.json",
    "src/shared/exec.ts",
    "src/shared/write-file.ts",
    "src/key/cli.ts",
    "src/cite/commands/remove.ts",
    "src/docevals/judge/provider.ts",
    "src/tracevals/graders/command.ts",
    "src/test/core/claude-code.ts",
    "src/graph/commands/fill-questions.ts",
    "src/site/commands/annotate.ts",
    "src/graph/core/config-schema.json",
    "src/meta/core/validator.ts",
    "src/meta/schemas/okf.json",
    "docs/public/schemas/okf.json",
    "scripts/release-derive.mjs",
    "scripts/review-context.mjs",
  ])("is deep when the diff touches %s", (file) => {
    expect(reviewEffort(["README.md", file])).toBe("deep");
  });

  it("is light for prose beside the High paths, not in them", () => {
    expect(reviewEffort(["docs/proposals/0133-x.md"])).toBe("light");
  });

  // CODEOWNERS arrives with proposal 0134.
  it.skipIf(!existsSync(".github/CODEOWNERS"))("is deep for every path that needs a code owner", () => {
    const owned = readFileSync(".github/CODEOWNERS", "utf8").match(/^\/\S+/gm) ?? [];
    expect(owned.length).toBeGreaterThan(5);
    for (const path of owned) {
      const file = path.slice(1).replaceAll("*", "x").replace(/\/$/, "/x");
      expect(reviewEffort([file]), file).toBe("deep");
    }
  });
});

describe("reviewModel", () => {
  it.each([
    [["README.md", "src/meta/core/validator.ts"], "claude-opus-5-5"],
    [["src/a11y/core/analyzer.ts"], "claude-sonnet-5-5"],
    [["README.md"], "claude-sonnet-5-5"],
    [[], "claude-sonnet-5-5"],
  ])("%j gets %s", (files, model) => {
    expect(reviewModel(files)).toBe(model);
    const args = ["scripts/review-context.mjs", "model"];
    expect(execFileSync(process.execPath, args, { input: files.join("\n"), encoding: "utf8" }).trim()).toBe(model);
  });
});

describe("missingAgents", () => {
  const call = (name: string, id = name) => ({
    parent_tool_use_id: null,
    message: { content: [{ type: "text" }, { type: "tool_use", name, id }] },
  });
  const result = (id: string, is_error: boolean) => ({
    message: { content: [{ type: "tool_result", tool_use_id: id, is_error }] },
  });
  const agents = (n: number) =>
    Array.from({ length: n }, (_, i) => [call(i % 2 ? "Task" : "Agent", `t${i}`), result(`t${i}`, false)]).flat();
  const comment = call("mcp__github_inline_comment__create_inline_comment");

  it.each([
    ["standard", 0, 3],
    ["standard", 3, 0],
    ["deep", 3, 1],
    ["deep", 4, 0],
    ["light", 0, 0],
    // An effort it can't read must not waive the check.
    ["", 0, 3],
  ])("%s with no finding and %i launches is short by %i", (effort, launched, missing) => {
    expect(missingAgents(agents(launched), effort)).toBe(missing);
  });

  it.each([
    ["standard", 3, 1],
    ["standard", 4, 0],
    ["deep", 4, 3],
    ["deep", 7, 0],
    ["light", 0, 0],
  ])("%s with a finding and %i launches is short by %i", (effort, launched, missing) => {
    expect(missingAgents([...agents(launched), comment], effort)).toBe(missing);
    // The eval's findings go to a file instead.
    expect(missingAgents(agents(launched), effort, 2)).toBe(missing);
  });

  it("does not count a launch that failed, never returned, or came from a subagent", () => {
    expect(missingAgents([...agents(2), call("Task", "x"), result("x", true)], "standard")).toBe(1);
    expect(missingAgents([...agents(2), call("Task", "x")], "standard")).toBe(1);
    const nested = agents(3).map((m) => ({ ...m, parent_tool_use_id: "t9" }));
    expect(missingAgents([...nested, { type: "result" }], "standard")).toBe(3);
  });

  it("exits 1 when launches are missing or the log can't be read", () => {
    const dir = mkdtempSync(join(tmpdir(), "review-agents-"));
    try {
      const [log, findings] = [join(dir, "log.json"), join(dir, "findings.json")];
      const run = (...args: string[]) =>
        spawnSync(process.execPath, ["scripts/review-context.mjs", "agents", log, "standard", ...args], { encoding: "utf8" });
      expect(run().status).toBe(1);
      writeFileSync(log, JSON.stringify(agents(3)));
      expect(run().status).toBe(0);
      // The eval's model writes this file, or doesn't. The score reports that.
      expect(run(findings).status).toBe(0);
      for (const [text, status] of [["[]", 0], ["Found nothing.", 0], ["[{}]", 1]] as const) {
        writeFileSync(findings, text);
        expect(run(findings).status, text).toBe(status);
      }
      expect(run(findings).stderr).toMatch(/::error::.*1 too few/);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("priorFindings", () => {
  const comment = (login: string, path: string, line: number | null, body: string, in_reply_to_id?: number) => ({
    user: { login },
    path,
    line,
    body,
    ...(in_reply_to_id === undefined ? {} : { in_reply_to_id }),
  });

  it("lists the bot's top-level findings, then its last summary", () => {
    const comments = [
      comment(BOT, "src/a.ts", 10, "**Important** swallowed error\n\ndetail"),
      comment("hawkeyexl", "src/a.ts", 10, "outcome: fixed", 1),
      comment(BOT, "src/b.ts", null, "**Nit** naming"),
    ];
    const reviews = [review(BOT, "a1", "COMMENTED", "old"), review(BOT, "b2", "DISMISSED", "1 Important")];
    expect(priorFindings(comments, reviews)).toBe(
      "- src/a.ts:10 **Important** swallowed error\n- src/b.ts **Nit** naming\nLast review summary:\n1 Important",
    );
  });

  it("is empty when there are none", () => {
    expect(priorFindings([])).toBe("");
  });
});

describe("openFindings", () => {
  const thread = (login: string, body: string, isResolved = false) => ({
    isResolved,
    path: "src/a.ts",
    line: 3,
    comments: { nodes: [{ body, author: { login } }] },
  });

  it("lists the bot's unresolved Important and Security threads only", () => {
    const threads = [
      thread("claude", "**Important** a\nmore"),
      thread("claude", "**Security** b"),
      thread("claude", "**Nit** c"),
      thread("claude", "**Important** d", true),
      thread("hawkeyexl", "Important: e"),
      { ...thread("claude", ""), comments: { nodes: [] } },
    ];
    expect(openFindings(threads)).toEqual(["- src/a.ts:3 **Important** a", "- src/a.ts:3 **Security** b"]);
  });
});

describe("canApprove", () => {
  const person = { user: { type: "User" } };

  it.each([
    ["admin", true],
    ["write", true],
    ["read", false],
    ["none", false],
  ])("a person with %s permission: %s", (permission, allowed) => {
    expect(canApprove(person, permission, "success")).toBe(allowed);
  });

  it("refuses a bot's PR, so Promptless PRs need a person", () => {
    expect(canApprove({ user: { type: "Bot" } }, "write", "success")).toBe(false);
  });

  it.each(["failure", "cancelled", "skipped", undefined])("refuses when the security pass was %s", (result) => {
    expect(canApprove(person, "admin", result)).toBe(false);
  });

  it("refuses when the PR could not be read", () => {
    expect(canApprove(undefined, "admin", "success")).toBe(false);
  });
});

describe("wasPosted", () => {
  const run = { head: "a1", since: "2026-12-15T10:00:00Z", kind: "review" as const };
  const posted = { ...review(BOT, "a1"), submitted_at: "2026-12-15T10:05:00Z" };

  it("finds the summary this run submitted", () => {
    expect(wasPosted([posted], run)).toBe(true);
    expect(wasPosted([{ ...posted, body: "2 Security findings" }], { ...run, kind: "security" })).toBe(true);
  });

  it.each([
    ["an earlier run's", { submitted_at: "2026-12-15T09:00:00Z" }],
    ["another commit's", { commit_id: "b2" }],
    ["a draft", { state: "PENDING" }],
    ["an inline comment's wrapper", { body: "" }],
    ["the other pass's", { body: "No security findings" }],
    ["a person's", { user: { login: "hawkeyexl" } }],
  ])("does not accept %s", (_name, change) => {
    expect(wasPosted([{ ...posted, ...change }], run)).toBe(false);
  });
});
