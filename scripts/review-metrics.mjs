/**
 * Review metrics (proposal 0135): how much human review merged PRs took, how
 * many bot rounds, how long they waited, how often main was reverted, and what
 * the author said happened to each bot finding.
 *
 * Usage: node scripts/review-metrics.mjs <owner/repo> [days=30]
 * Prints a Markdown report. Only reads from the GitHub API.
 */
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const BOT = "claude[bot]";
const OUTCOMES = ["fixed", "wrong", "intentional", "didn't matter", "untagged"];
const OUTCOME = /^\s*outcome:\s*(fixed|wrong|intentional|didn['’]?t matter)\b/i;

/** Nearest rank; null for an empty list. */
export function percentile(values, p) {
  const sorted = values.toSorted((a, b) => a - b);
  return sorted[Math.max(0, Math.ceil((p / 100) * sorted.length) - 1)] ?? null;
}
const spread = (values) => ({ median: percentile(values, 50), p95: percentile(values, 95) });

// The ruleset dismisses an approval on the next push, so DISMISSED is an
// approval that a push outdated. It took a review all the same.
const approved = (r) => r.state === "APPROVED" || r.state === "DISMISSED";

/** The bot's summaries. Not its security ones, or the empty wrapper around each inline comment. */
export function botRounds(reviews) {
  return reviews.filter(
    (r) => r.user?.login === BOT && r.state !== "PENDING" && r.body && !/^\W*(no|\d+) security finding/i.test(r.body),
  ).length;
}

const humanApprovals = (reviews) =>
  new Set(reviews.filter((r) => approved(r) && r.user && r.user.type !== "Bot").map((r) => r.user.login)).size;

const noOutcomes = () => ({ counts: Object.fromEntries(OUTCOMES.map((k) => [k, 0])), wrong: [] });

/** Reads the `outcome:` reply on each bot thread. The last one in a thread wins. */
export function outcomeTally(comments) {
  const tally = noOutcomes();
  for (const finding of comments.filter((c) => c.user?.login === BOT && !c.in_reply_to_id)) {
    const tag = comments
      .filter((c) => c.in_reply_to_id === finding.id)
      .map((c) => OUTCOME.exec(c.body)?.[1]?.toLowerCase())
      .filter(Boolean)
      .at(-1);
    const outcome = tag?.startsWith("didn") ? "didn't matter" : (tag ?? "untagged");
    tally.counts[outcome]++;
    if (outcome === "wrong") tally.wrong.push(finding.body.split("\n")[0].trim());
  }
  return tally;
}

export function summarize(prs, mainSubjects) {
  const outcomes = noOutcomes();
  for (const pr of prs) {
    const { counts, wrong } = outcomeTally(pr.comments);
    for (const k of OUTCOMES) outcomes.counts[k] += counts[k];
    outcomes.wrong.push(...wrong.map((w) => `#${pr.number}: ${w}`));
  }
  return {
    prs: prs.length,
    humanApprovals: spread(prs.map((p) => humanApprovals(p.reviews))),
    botRounds: spread(prs.map((p) => botRounds(p.reviews))),
    hoursToMerge: spread(prs.map((p) => Math.round((Date.parse(p.merged_at) - Date.parse(p.created_at)) / 36e5))),
    // GitHub's button writes `Revert "..."`; a conventional commit, `revert: ...`.
    reverts: mainSubjects.filter((s) => /^revert\b/i.test(s)).length,
    outcomes,
  };
}

function markdown(s, days) {
  const row = (name, v) => `| ${name} | ${v.median ?? "-"} | ${v.p95 ?? "-"} |`;
  return [
    `## Review metrics: last ${days} days, ${s.prs} PRs merged into main`,
    "",
    "| Metric | Median | p95 |",
    "|---|---|---|",
    row("Human approvals per PR", s.humanApprovals),
    row("Bot review rounds", s.botRounds),
    row("Hours from open to merge", s.hoursToMerge),
    "",
    `Reverts on main: **${s.reverts}**`,
    "",
    `Finding outcomes: ${OUTCOMES.map((k) => `${k} ${s.outcomes.counts[k]}`).join(", ")}`,
    ...(s.outcomes.wrong.length > 0
      ? ["", "Marked wrong, so candidates for a line in REVIEW.md:", ...s.outcomes.wrong.map((w) => `- ${w}`)]
      : []),
    "",
  ].join("\n");
}

function main([repo, daysArg = "30"]) {
  const days = Number(daysArg);
  if (!repo || !(days > 0)) {
    console.error("usage: review-metrics.mjs <owner/repo> [days=30]");
    process.exit(2);
  }
  const get = (path) => {
    const args = ["api", "--paginate", "--slurp", path];
    return JSON.parse(execFileSync("gh", args, { encoding: "utf8", maxBuffer: 1 << 28 })).flat();
  };
  const since = new Date(Date.now() - days * 864e5).toISOString().replace(/\.\d+Z$/, "Z");
  const query = encodeURIComponent(`repo:${repo} is:pr is:merged base:main merged:>=${since}`);
  // ponytail: search returns 1,000 results at most. Split the range if a window ever holds more.
  const prs = get(`search/issues?q=${query}&per_page=100`)
    .flatMap((page) => page.items)
    .map((item) => {
      const base = `repos/${repo}/pulls/${item.number}`;
      return {
        number: item.number,
        created_at: item.created_at,
        merged_at: item.pull_request.merged_at,
        reviews: get(`${base}/reviews?per_page=100`),
        comments: get(`${base}/comments?per_page=100`),
      };
    });
  const subjects = get(`repos/${repo}/commits?sha=main&since=${since}&per_page=100`).map(
    (c) => c.commit.message.split("\n")[0],
  );
  process.stdout.write(markdown(summarize(prs, subjects), days));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
