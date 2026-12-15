/**
 * The `all-checks` gate (proposal 0134). Waits for every other check run and
 * commit status on a commit, then fails if any of them did not pass. Skipped
 * and neutral count as passing, so a path-filtered job that did not run does
 * not block.
 *
 * Usage: node scripts/all-checks.mjs <owner/repo> <sha>
 */
import { execFileSync } from "node:child_process";
import { setTimeout as sleep } from "node:timers/promises";
import { pathToFileURL } from "node:url";

const SELF = "all-checks"; // the job id in all-checks.yml
const PASS = new Set(["success", "skipped", "neutral"]);

// A workflow that runs twice on one commit, as commitlint does when a PR title
// is edited, leaves a check run from each. Only the newest says where it stands.
function newestByName(runs) {
  const newest = new Map();
  const order = (a, b) => (a.started_at ?? "").localeCompare(b.started_at ?? "") || (a.id ?? 0) - (b.id ?? 0);
  for (const run of [...runs].sort(order)) newest.set(run.name, run);
  return [...newest.values()];
}

export function evaluate(checkRuns, statuses = []) {
  const failing = [];
  const pending = [];
  const runs = newestByName(checkRuns.filter((r) => r.name !== SELF));
  for (const r of runs) {
    if (r.status !== "completed") pending.push(r.name);
    else if (!PASS.has(r.conclusion)) failing.push(`${r.name} (${r.conclusion})`);
  }
  for (const s of statuses) {
    if (s.state === "pending") pending.push(s.context);
    else if (s.state !== "success") failing.push(`${s.context} (${s.state})`);
  }
  // Nothing reported means the other workflows have not started yet.
  const waiting = pending.length > 0 || runs.length + statuses.length === 0;
  return { state: failing.length > 0 ? "fail" : waiting ? "pending" : "pass", failing, pending };
}

async function main([repo, sha]) {
  if (!repo || !sha) {
    console.error("usage: all-checks.mjs <owner/repo> <sha>");
    process.exit(2);
  }
  const get = (path) => {
    const args = ["api", "--paginate", "--slurp", `repos/${repo}/commits/${sha}/${path}?per_page=100`];
    return JSON.parse(execFileSync("gh", args, { encoding: "utf8", maxBuffer: 1 << 28 }));
  };
  // Workflows start a little apart. A pass counts only after three minutes, and
  // only when the poll before it passed too.
  const settled = Date.now() + 3 * 60_000;
  let passedBefore = false;
  for (;;) {
    let result;
    try {
      const runs = get("check-runs").flatMap((p) => p.check_runs);
      const statuses = get("status").flatMap((p) => p.statuses);
      result = evaluate(runs, statuses);
    } catch (err) {
      // The job's timeout bounds the retries.
      console.log(`Could not read the checks, retrying: ${err.message}`);
      result = { state: "pending", failing: [], pending: [] };
    }
    if (result.state === "fail") {
      console.log(`Failed: ${result.failing.join(", ")}`);
      console.log("Re-run the failed checks, then re-run this one.");
      process.exit(1);
    }
    const passed = result.state === "pass";
    if (passed && passedBefore && Date.now() >= settled) {
      console.log("Every check passed.");
      return;
    }
    passedBefore = passed;
    if (result.pending.length > 0) console.log(`Waiting on ${result.pending.join(", ")}`);
    await sleep(30_000);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main(process.argv.slice(2));
