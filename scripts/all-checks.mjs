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

// The job id in all-checks.yml, which is the name the checks API reports.
const SELF = "all-checks";
const PASS = new Set(["success", "skipped", "neutral"]);

// A workflow that runs twice on one commit, as commitlint does when a PR title
// is edited, leaves check runs from both. Only the newest run of a check says
// where it stands. The workflow is part of the key, because two workflows can
// share a job name. A run can also report one name twice, so this keeps all of
// the newest run's. A skipped re-run never hides an earlier result.
function newestRuns(runs) {
  const groups = Map.groupBy(
    runs.filter((r) => r.conclusion !== "skipped"),
    (r) => `${r.workflow ?? ""}/${r.name}`,
  );
  const order = (a, b) => (a.started_at ?? "").localeCompare(b.started_at ?? "") || a.id - b.id;
  const suite = (r) => r.check_suite?.id ?? r.id;
  return [...groups.values()].flatMap((group) => {
    const newest = group.toSorted(order).at(-1);
    return group.filter((r) => suite(r) === suite(newest));
  });
}

export function evaluate(checkRuns, statuses = []) {
  const failing = [];
  const pending = [];
  const reported = checkRuns.filter((r) => r.name !== SELF);
  for (const r of newestRuns(reported)) {
    if (r.status !== "completed") pending.push(r.name);
    else if (!PASS.has(r.conclusion)) failing.push(`${r.name} (${r.conclusion})`);
  }
  for (const s of statuses) {
    if (s.state === "pending") pending.push(s.context);
    else if (s.state !== "success") failing.push(`${s.context} (${s.state})`);
  }
  // Nothing reported means the other workflows have not started yet.
  const waiting = pending.length > 0 || reported.length + statuses.length === 0;
  return { state: failing.length > 0 ? "fail" : waiting ? "pending" : "pass", failing, pending };
}

async function main([repo, sha]) {
  if (!repo || !sha) {
    console.error("usage: all-checks.mjs <owner/repo> <sha>");
    process.exit(2);
  }
  const get = (path) => {
    const args = ["api", "--paginate", "--slurp", `repos/${repo}/${path}`];
    return JSON.parse(execFileSync("gh", args, { encoding: "utf8", maxBuffer: 1 << 28 }));
  };
  // Workflows start a little apart. A pass counts only after three minutes, and
  // only when the poll before it passed too.
  const settled = Date.now() + 3 * 60_000;
  let passedBefore = false;
  for (;;) {
    let result = { state: "pending", failing: [], pending: [] };
    let runs;
    let statuses;
    try {
      // A check run doesn't name its workflow. Its check suite links the two.
      const workflows = new Map(
        get(`actions/runs?head_sha=${sha}&per_page=100`)
          .flatMap((p) => p.workflow_runs)
          .map((w) => [w.check_suite_id, w.workflow_id]),
      );
      runs = get(`commits/${sha}/check-runs?per_page=100`)
        .flatMap((p) => p.check_runs)
        .map((r) => ({ ...r, workflow: workflows.get(r.check_suite?.id) }));
      statuses = get(`commits/${sha}/status?per_page=100`).flatMap((p) => p.statuses);
    } catch (err) {
      // The job's timeout bounds the retries.
      console.log(`Could not read the checks, retrying: ${err.message}`);
    }
    // Outside the try, so that a bug here fails at once and isn't retried.
    if (runs && statuses) result = evaluate(runs, statuses);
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
