/**
 * Run only the tests a change can affect. ci.yml runs this on pull requests;
 * the full suite still runs on every platform before a publish.
 *
 * Usage:
 *   node scripts/test-changed.mjs [base-ref] [vitest-run-options...]
 *
 * base-ref defaults to origin/main. Any further options, such as
 * `--shard=1/3`, go to `vitest run` unchanged.
 *
 * The selection rule lives in `scripts/lib/select-tests.mjs`, which says why it
 * is shaped the way it is. This file is the git and vitest plumbing around it.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { selectTests, spawnsBuiltBin } from "./lib/select-tests.mjs";

const [base = "origin/main", ...runOptions] = process.argv.slice(2);
const git = (...args) => execFileSync("git", args, { encoding: "utf8" });
const lines = (text) => text.split(/\r?\n/).filter(Boolean);
// npx resolves the local vitest; shell on Windows, where npx is npx.cmd.
const vitest = (...args) =>
  spawnSync("npx", ["vitest", ...args], { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8", shell: process.platform === "win32" });

// The same comparison vitest's `--changed <ref>` makes: the working tree
// against the ref. On a PR's merge commit the ref is the base branch's tip.
const changed = lines(git("diff", "--name-only", base));

const builtBinTests = readdirSync("test", { recursive: true, encoding: "utf8" })
  .map((f) => join("test", f).replaceAll("\\", "/"))
  .filter((f) => f.endsWith(".test.ts") && spawnsBuiltBin(readFileSync(f, "utf8")));

const selection = selectTests(changed, builtBinTests);
let files = [];
if (!selection.all) {
  const listed = vitest("list", "--changed", base, "--filesOnly", "--passWithNoTests");
  if (listed.status !== 0) process.exit(listed.status ?? 2);
  // `--filesOnly` prints one test file path per line. If a vitest upgrade
  // changes that, fail toward the whole suite rather than run the wrong set.
  const graphed = lines(listed.stdout).map((f) => f.trim().replaceAll("\\", "/"));
  const unexpected = graphed.find((f) => !f.endsWith(".test.ts") || !existsSync(f));
  if (unexpected !== undefined) {
    console.error(`test-changed: unexpected \`vitest list --filesOnly\` line "${unexpected}"; running the whole suite`);
  } else {
    files = [...new Set([...graphed, ...selection.alsoRun])];
    if (files.length === 0) {
      console.error(`test-changed: no test depends on the ${changed.length} changed file(s); nothing to run`);
      process.exit(0);
    }
    console.error(`test-changed: running ${files.length} test file(s) for ${changed.length} changed file(s)`);
  }
} else {
  console.error("test-changed: a change outside the import graph; running the whole suite");
}

// An empty `files` runs the whole suite.
// `--passWithNoTests`: a shard of a short selection can be empty.
const run = spawnSync("npx", ["vitest", "run", ...files, ...runOptions, "--passWithNoTests"], { stdio: "inherit", shell: process.platform === "win32" });
process.exit(run.status ?? 2);
