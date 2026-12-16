/**
 * Scores the PR reviewer on past PRs that shipped a bug (proposal 0135).
 *
 * Usage:
 *   node scripts/review-eval.mjs score <cases.json> <case-id> <findings.json> <model>
 *     Prints one case's result, with its model and findings, as JSON. findings.json is [{path, line}, ...].
 *   node scripts/review-eval.mjs report <result.json>...
 *     Prints a Markdown summary.
 */
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

// A finding this close to the bug counts. Reviewers anchor on a nearby line of
// the same hunk.
const SLACK = 3;

export function scoreCase(c, findings) {
  if (findings === null) return { id: c.id, ran: false, hit: null, falsePositives: 0 };
  if (!c.bug) return { id: c.id, ran: true, hit: null, falsePositives: findings.length };
  const { path, lines } = c.bug;
  const near = (f) => f.path === path && f.line >= lines[0] - SLACK && f.line <= lines[1] + SLACK;
  return { id: c.id, ran: true, hit: findings.some(near), falsePositives: findings.filter((f) => !near(f)).length };
}

export function report(results) {
  if (results.length === 0) return "## Reviewer eval: no case produced a result\n";
  const bugs = results.filter((r) => r.hit !== null);
  const missing = results.filter((r) => !r.ran).length;
  const found = (r) => (!r.ran ? "did not run" : r.hit === null ? "clean case" : r.hit ? "yes" : "no");
  return [
    `## Reviewer eval: found ${bugs.filter((r) => r.hit).length} of ${bugs.length} bugs, ${results.reduce((n, r) => n + r.falsePositives, 0)} false positives`,
    "",
    ...(missing > 0 ? [`**${missing} of ${results.length} cases did not run, so this is not a score.**`, ""] : []),
    "| Case | Bug found | False positives | Model |",
    "|---|---|---|---|",
    ...results.map((r) => `| ${r.id} | ${found(r)} | ${r.ran ? r.falsePositives : "-"} | ${r.model ?? "-"} |`),
    "",
  ].join("\n");
}

/** Null, meaning the case did not run, when the model wrote no usable list. */
function readFindings(file) {
  if (!existsSync(file)) return null;
  try {
    const findings = JSON.parse(readFileSync(file, "utf8"));
    if (Array.isArray(findings)) return findings;
  } catch {
    // Reported below.
  }
  console.error(`${file} is not a JSON array, so the case counts as not run.`);
  return null;
}

function main([command, ...args]) {
  if (command === "score" && args.length === 4) {
    const [casesFile, id, findingsFile, model] = args;
    const c = JSON.parse(readFileSync(casesFile, "utf8")).find((x) => x.id === id);
    if (!c) throw new Error(`no case ${id} in ${casesFile}`);
    const findings = readFindings(findingsFile);
    console.log(JSON.stringify({ ...scoreCase(c, findings), model, findings }));
  } else if (command === "report") {
    process.stdout.write(report(args.map((f) => JSON.parse(readFileSync(f, "utf8")))));
  } else {
    console.error("usage: review-eval.mjs score <cases.json> <case-id> <findings.json> <model> | report <result.json>...");
    process.exit(2);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
