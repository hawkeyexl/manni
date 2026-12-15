/**
 * Context for the automated PR review (proposal 0133). It says which round
 * this is, what the bot already reported, how much effort the diff warrants,
 * and whether the bot may approve. claude-pr-review.yml runs it first.
 *
 * Usage: node scripts/review-context.mjs <owner/repo> <pr> <findings-file>
 *
 * Writes round, last_sha, effort, model, findings_file and approve_allowed to
 * $GITHUB_OUTPUT. Only reads from the GitHub API.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const BOT = "claude[bot]";

// PENDING is the action's own draft. DISMISSED still counts: the ruleset
// dismisses an approval on the next push, and that was a round all the same.
const byBot = (reviews) => reviews.filter((r) => r.user?.login === BOT && r.state !== "PENDING");

export function reviewRound(reviews) {
  const mine = byBot(reviews);
  return { round: mine.length + 1, lastSha: mine.at(-1)?.commit_id ?? "" };
}

const PROSE = /\.mdx?$/;
// The High tier, plus meta's core, which every command's result passes through.
const DEEP = [
  /^\.github\/(workflows\/|CODEOWNERS$)/,
  /^\.releaserc\.json$/,
  /^action\.yml$/,
  /^plugin\//,
  /^scripts\/(release-.*|review-context|all-checks)\.mjs$/,
  /^src\/key\//,
  /^src\/shared\/(encryption.*|exec)\.ts$/,
  /^src\/meta\/(core|schemas)\//,
  /^docs\/public\/schemas\//,
];

export function reviewEffort(files) {
  if (files.some((f) => DEEP.some((re) => re.test(f)))) return "deep";
  // An empty list means the lookup failed, which must not shrink the review.
  if (files.length > 0 && files.every((f) => PROSE.test(f))) return "light";
  return "standard";
}

const MODEL = { light: "claude-sonnet-4-6", standard: "claude-sonnet-4-6", deep: "claude-opus-5-5" };

export function priorFindings(comments, reviews = []) {
  const lines = comments
    .filter((c) => c.user?.login === BOT && !c.in_reply_to_id)
    .map((c) => `- ${c.line ? `${c.path}:${c.line}` : c.path} ${c.body.split("\n")[0].trim()}`);
  const summary = byBot(reviews).at(-1)?.body?.trim();
  if (summary) lines.push(`Last review summary:\n${summary}`);
  return lines.join("\n");
}

const MAINTAINER = new Set(["OWNER", "MEMBER", "COLLABORATOR"]);

/** Only a maintainer's own PR. A bot's or an outside contributor's needs a person. */
export function canApprove(pr) {
  return pr?.user?.type === "User" && MAINTAINER.has(pr.author_association);
}

function main([repo, pr, findingsFile]) {
  if (!repo || !pr || !findingsFile) {
    console.error("usage: review-context.mjs <owner/repo> <pr> <findings-file>");
    process.exit(2);
  }
  const get = (path) => {
    const args = ["api", "--paginate", "--slurp", `repos/${repo}/pulls/${pr}${path}`];
    return JSON.parse(execFileSync("gh", args, { encoding: "utf8", maxBuffer: 1 << 28 })).flat();
  };
  // Any failed read fails the step, so nothing is approved on a guess.
  const reviews = get("/reviews?per_page=100");
  const effort = reviewEffort(get("/files?per_page=100").map((f) => f.filename));
  const { round, lastSha } = reviewRound(reviews);
  writeFileSync(findingsFile, priorFindings(get("/comments?per_page=100"), reviews) || "(none)\n");
  const out = {
    round,
    last_sha: lastSha,
    effort,
    model: MODEL[effort],
    findings_file: findingsFile,
    approve_allowed: canApprove(get("")[0]),
  };
  const text = Object.entries(out).map(([k, v]) => `${k}=${v}\n`).join("");
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, text);
  process.stdout.write(text);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
