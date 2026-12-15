/**
 * Guard for `scripts/review-context.mjs` (proposal 0133), which tells the PR
 * reviewer its round, its effort, what it already said, and whether it may
 * approve. That last answer decides whether a PR can merge with no person.
 */
import { describe, expect, it } from "vitest";
import { canApprove, priorFindings, reviewEffort, reviewRound } from "../scripts/review-context.mjs";

const BOT = "claude[bot]";
const review = (login: string, commit_id: string, state = "COMMENTED", body = "") => ({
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

  it("counts an approval that a later push dismissed", () => {
    // The ruleset dismisses approvals on push, which turns APPROVED into
    // DISMISSED. Skipping those would reset the round cap on every push.
    expect(reviewRound([review(BOT, "a1"), review(BOT, "b2", "DISMISSED")])).toEqual({ round: 3, lastSha: "b2" });
  });
});

describe("reviewEffort", () => {
  it.each([
    [["docs/src/content/docs/index.mdx", "README.md"], "light"],
    [["src/lint/cli.ts", "test/x.test.ts"], "standard"],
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
    "src/key/cli.ts",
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

describe("canApprove", () => {
  it.each([
    ["OWNER", "User", true],
    ["MEMBER", "User", true],
    ["COLLABORATOR", "User", true],
    ["CONTRIBUTOR", "User", false],
    ["FIRST_TIME_CONTRIBUTOR", "User", false],
    // Promptless and app-opened PRs need a person, whatever access the app has.
    ["COLLABORATOR", "Bot", false],
    ["OWNER", "Bot", false],
  ])("author %s of type %s: %s", (author_association, type, allowed) => {
    expect(canApprove({ author_association, user: { type } })).toBe(allowed);
  });

  it("refuses when the PR could not be read", () => {
    expect(canApprove(undefined)).toBe(false);
    expect(canApprove({ author_association: "OWNER" })).toBe(false);
  });
});
