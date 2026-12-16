/**
 * Context for the automated PR review (proposal 0133). It says which round
 * this is, what the bot already reported, how much effort the diff warrants,
 * and whether the bot may approve. claude-pr-review.yml runs it first.
 *
 * Usage: node scripts/review-context.mjs <owner/repo> <pr> <findings-file>
 *   Writes started, round, last_sha, effort, model, findings_file,
 *   approve_allowed and open_findings to $GITHUB_OUTPUT.
 *
 * Usage: node scripts/review-context.mjs posted <owner/repo> <pr> <head> <since> <review|security>
 *   Exits 1 if the bot submitted no such review on <head> since <since>.
 *
 * Usage: node scripts/review-context.mjs agents <execution-file> <effort> [findings.json]
 *   Exits 1 if the reviewer launched fewer subagents than its effort needs.
 *
 * Usage: node scripts/review-context.mjs model < <changed files, one per line>
 *   Prints the model for a review of those files.
 *
 * Only reads from the GitHub API.
 */
import { execFileSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const BOT = "claude[bot]";

// The security pass posts as the same bot. Its body opens with this count.
const isSecurity = (r) => /^\W*(no|\d+) security finding/i.test(r.body ?? "");

// GitHub wraps each inline comment in a review with no body; only a summary has
// one. PENDING is a draft. DISMISSED still counts: the ruleset dismisses an
// approval on the next push, and that was a round all the same.
const byBot = (reviews) => reviews.filter((r) => r.user?.login === BOT && r.state !== "PENDING" && r.body);
const summaries = (reviews) => byBot(reviews).filter((r) => !isSecurity(r));

/**
 * `passed` says whether a commit's review job passed. A rejected review doesn't
 * cover its commit, so the next one starts from the last commit that passed.
 */
export function reviewRound(reviews, passed = () => true) {
  const mine = summaries(reviews);
  return { round: mine.length + 1, lastSha: mine.findLast((r) => passed(r.commit_id))?.commit_id ?? "" };
}

const PROSE = /\.mdx?$/;
// The sensitive paths: a deep review, on the stronger model. Every path in
// CODEOWNERS has to match. The src/ entries below go further than it does.
const DEEP = [
  /^\.github\/(workflows\/|CODEOWNERS$)/,
  /^\.releaserc\.json$/,
  /^action\.yml$/,
  /^plugin\//,
  /^scripts\/(release-.*|review-context|all-checks)\.mjs$/,
  /^docs\/public\/schemas\//,
  /^src\/(key|shared)\//, // keys, encryption, providers, file writes, spawning: every command uses them
  /^src\/(meta|cite)\/(core|commands|schemas)\//, // schema trust and fetching, git, rewriting pages and manifests
  /^src\/(docevals|tracevals)\/(judge|graders)\//, // model calls, redaction, running an eval's commands
  /^src\/test\//, // runs Claude Code and Doc Detective on the user's pages
  /^src\/(lint\/tools\/|site\/core\/run\.ts$|term\/core\/vale\.ts$)/, // run other programs
  /^src\/[^/]+\/(commands\/)?(fill|annotate|write)/, // call models and write the result into the user's pages
  /^src\/graph\/core\/frontmatter-edit\.ts$/, // rewrites pages
  /^src\/[^/]+\/core\/config(-schema)?\.(ts|json)$/, // the public config
];

export function reviewEffort(files) {
  if (files.some((f) => DEEP.some((re) => re.test(f)))) return "deep";
  // An empty list means the lookup failed, which must not shrink the review.
  if (files.length > 0 && files.every((f) => PROSE.test(f))) return "light";
  return "standard";
}

export const reviewModel = (files) => (reviewEffort(files) === "deep" ? "claude-opus-5-5" : "claude-sonnet-5-5");

export function priorFindings(comments, reviews = []) {
  const lines = comments
    .filter((c) => c.user?.login === BOT && !c.in_reply_to_id)
    .map((c) => `- ${c.line ? `${c.path}:${c.line}` : c.path} ${c.body.split("\n")[0].trim()}`);
  const summary = summaries(reviews).at(-1)?.body?.trim();
  if (summary) lines.push(`Last review summary:\n${summary}`);
  return lines.join("\n");
}

/** The bot's unresolved Important and Security threads. */
export function openFindings(threads) {
  return threads
    .map((t) => ({ ...t, first: t.comments.nodes[0] }))
    // GraphQL names the bot without its "[bot]" suffix.
    .filter((t) => !t.isResolved && t.first?.author?.login === "claude" && /^\W*(Important|Security)\b/i.test(t.first.body))
    .map((t) => `- ${t.line ? `${t.path}:${t.line}` : t.path} ${t.first.body.split("\n")[0].trim()}`);
}

/**
 * Only a maintainer's own PR, after a security pass that succeeded. A bot's PR
 * or an outside contributor's needs a person. This takes the author's repo
 * permission: `author_association` can hide a maintainer from a workflow token.
 */
export function canApprove(pr, permission, security) {
  return pr?.user?.type === "User" && security === "success" && (permission === "admin" || permission === "write");
}

/** Whether this run submitted its review. */
export function wasPosted(reviews, { head, since, kind }) {
  return byBot(reviews).some(
    (r) =>
      r.commit_id === head &&
      Date.parse(r.submitted_at) >= Date.parse(since) &&
      isSecurity(r) === (kind === "security"),
  );
}

// Finders, then the verifiers needed once there is a finding. The prompt in
// claude-pr-review.yml asks for the same numbers.
const AGENTS = { light: [0, 0], standard: [3, 1], deep: [4, 3] };

/**
 * How many more subagents the review had to launch (proposal 0136). `messages`
 * is the action's execution file. An unknown effort counts as standard.
 */
// ponytail: counts launches, not roles, so a relaunched finder can pass for a
// verifier. Match on the agents' descriptions if that happens.
export function missingAgents(messages, effort, findings = 0) {
  const blocks = messages
    .filter((m) => !m.parent_tool_use_id && Array.isArray(m.message?.content))
    .flatMap((m) => m.message.content);
  const calls = blocks.filter((b) => b.type === "tool_use");
  // A refused or failed call has an error result, and never ran a subagent.
  const returned = new Set(blocks.filter((b) => b.type === "tool_result" && !b.is_error).map((b) => b.tool_use_id));
  const launched = calls.filter((b) => (b.name === "Task" || b.name === "Agent") && returned.has(b.id)).length;
  const found = findings + calls.filter((b) => b.name === "mcp__github_inline_comment__create_inline_comment").length;
  const [finders, verifiers] = AGENTS[effort] ?? AGENTS.standard;
  return Math.max(0, finders + (found > 0 ? verifiers : 0) - launched);
}

const gh = (...args) =>
  JSON.parse(execFileSync("gh", ["api", "--paginate", "--slurp", ...args], { encoding: "utf8", maxBuffer: 1 << 28 }));

const THREADS = `query($owner:String!,$name:String!,$pr:Int!,$endCursor:String){repository(owner:$owner,name:$name){pullRequest(number:$pr){
  reviewThreads(first:100,after:$endCursor){pageInfo{hasNextPage endCursor} nodes{isResolved path line comments(first:1){nodes{body author{login}}}}}}}}`;

function reviewThreads(repo, pr) {
  const [owner, name] = repo.split("/");
  const pages = gh("graphql", "-f", `query=${THREADS}`, "-f", `owner=${owner}`, "-f", `name=${name}`, "-F", `pr=${pr}`);
  return pages.flatMap((page) => page.data.repository.pullRequest.reviewThreads.nodes);
}

/** A failed lookup counts as not reviewed. That only widens the next diff. */
function reviewPassed(repo, sha) {
  try {
    return gh(`repos/${repo}/commits/${sha}/check-runs?check_name=review&per_page=100`)
      .flatMap((page) => page.check_runs)
      .some((r) => r.conclusion === "success");
  } catch (err) {
    console.error(`Could not read the review job on ${sha}, so it counts as not reviewed: ${err.message}`);
    return false;
  }
}

function usage() {
  console.error("usage: review-context.mjs <owner/repo> <pr> <findings-file>");
  console.error("       review-context.mjs posted <owner/repo> <pr> <head> <since> <review|security>");
  console.error("       review-context.mjs agents <execution-file> <effort> [findings.json]");
  console.error("       review-context.mjs model < <changed files>");
  process.exit(2);
}

function checkPosted([repo, pr, head, since, kind]) {
  if (!kind) usage();
  if (wasPosted(gh(`repos/${repo}/pulls/${pr}/reviews?per_page=100`).flat(), { head, since, kind })) return;
  console.error(`::error::Claude ran but posted no ${kind} summary on ${head}. Look for refused tool calls in the log.`);
  process.exit(1);
}

/** 0 when the eval's model wrote no usable list. Its score reports that. */
function countFindings(file) {
  try {
    const findings = JSON.parse(readFileSync(file, "utf8"));
    return Array.isArray(findings) ? findings.length : 0;
  } catch {
    return 0;
  }
}

function checkAgents([log, effort, findingsFile]) {
  if (!log) usage();
  const findings = findingsFile ? countFindings(findingsFile) : 0;
  const missing = missingAgents(JSON.parse(readFileSync(log, "utf8")), effort, findings);
  if (missing === 0) return;
  console.error(`::error::The review skipped its method: ${missing} too few subagents ran for ${effort} effort. Re-run it.`);
  process.exit(1);
}

function writeContext([repo, pr, findingsFile]) {
  if (!repo || !pr || !findingsFile) usage();
  const started = new Date().toISOString();
  const get = (path) => gh(`repos/${repo}/pulls/${pr}${path}`).flat();
  // A failed read here fails the step, so nothing is approved on a guess.
  const reviews = get("/reviews?per_page=100");
  const files = get("/files?per_page=100").map((f) => f.filename);
  const open = openFindings(reviewThreads(repo, pr));
  const pull = get("")[0];
  let permission = "none";
  try {
    permission = gh(`repos/${repo}/collaborators/${pull.user.login}/permission`)[0].permission;
  } catch {
    // GitHub answers 404 for some app authors. They can't be approved anyway.
    console.error(`Could not read ${pull.user.login}'s permission, so the bot won't approve.`);
  }
  const { round, lastSha } = reviewRound(reviews, (sha) => reviewPassed(repo, sha));
  const earlier = priorFindings(get("/comments?per_page=100"), reviews);
  writeFileSync(
    findingsFile,
    `Still open (Important and Security threads):\n${open.join("\n") || "(none)"}\n\nAll earlier findings:\n${earlier || "(none)"}\n`,
  );
  const out = {
    started,
    round,
    last_sha: lastSha,
    effort: reviewEffort(files),
    model: reviewModel(files),
    findings_file: findingsFile,
    approve_allowed: canApprove(pull, permission, process.env.SECURITY_RESULT),
    open_findings: open.length,
  };
  const text = Object.entries(out).map(([k, v]) => `${k}=${v}\n`).join("");
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, text);
  process.stdout.write(text);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  if (args[0] === "posted") checkPosted(args.slice(1));
  else if (args[0] === "agents") checkAgents(args.slice(1));
  else if (args[0] === "model") console.log(reviewModel(readFileSync(0, "utf8").split("\n").filter(Boolean)));
  else writeContext(args);
}
