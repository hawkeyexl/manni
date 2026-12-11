/**
 * Which tests a pull request has to run, from the files it changed.
 *
 * vitest's `--changed` walks the import graph, which covers most of the suite.
 * It misses two kinds of dependency. A test that spawns the built
 * `dist/cli.js` imports nothing from `src/`, yet every source file reaches it
 * through the build. And a test that reads a fixture, a doc, a schema or a
 * config from disk has no import edge to that file at all.
 *
 * So the rule is deliberately blunt. TypeScript under `src/` and `test/` is
 * left to the import graph, plus every built-bin test when any source changed.
 * Any other file, fixtures included, runs the whole suite. That trades some
 * speed on docs and config PRs for never skipping a test a change can break.
 */

/** TypeScript the import graph accounts for. Fixtures are data, whatever their extension. */
const GRAPHED = /^(src|test)\/.+\.[cm]?ts$/;
const FIXTURE = /^test\/fixtures\//;

/**
 * A path to the built bin or bundle, spelled the ways the tests spell it. A
 * false match only runs one test too many.
 */
const BUILT_BIN = /dist\/(cli|docmeta|index|runtime)\.js|["'`]dist["'`],\s*["'`](cli|docmeta|index|runtime)\.js["'`]/;

/**
 * @param {string[]} changed repo-relative paths, forward slashes
 * @param {string[]} builtBinTests test files that spawn or read the built output
 * @returns {{ all: true } | { all: false, alsoRun: string[] }}
 */
export function selectTests(changed, builtBinTests) {
  if (changed.length === 0) return { all: true };
  if (changed.some((f) => !GRAPHED.test(f) || FIXTURE.test(f))) return { all: true };
  const sourceChanged = changed.some((f) => f.startsWith("src/"));
  return { all: false, alsoRun: sourceChanged ? builtBinTests : [] };
}

/** @param {string} text a test file's source */
export function spawnsBuiltBin(text) {
  return BUILT_BIN.test(text);
}
