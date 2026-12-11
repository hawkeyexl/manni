/**
 * Guard for the PR test selection in `scripts/test-changed.mjs`.
 *
 * vitest's `--changed` follows imports, so it cannot see two kinds of
 * dependency here: a test that spawns the built `dist/cli.js`, and a test that
 * reads a fixture, a doc or a config from disk. The rule below is what keeps a
 * PR from skipping either.
 */
import { describe, it, expect } from "vitest";
import { selectTests, spawnsBuiltBin } from "../scripts/lib/select-tests.mjs";

const built = ["test/cli.integration.test.ts"];

describe("selectTests", () => {
  it("narrows to the import graph when only TypeScript under src/ and test/ changed", () => {
    expect(selectTests(["test/config.test.ts"], built)).toEqual({ all: false, alsoRun: [] });
    expect(selectTests(["test/helpers/x.mts"], built)).toEqual({ all: false, alsoRun: [] });
  });

  it("adds the built-bin tests when a source file changed", () => {
    expect(selectTests(["src/a11y/core/sitemap.ts"], built)).toEqual({ all: false, alsoRun: built });
  });

  it.each([
    "test/fixtures/missing-type.md",
    "test/fixtures/sample.ts",
    "test/helpers/fake-review-cli-bin.mjs",
    "src/meta/schemas/default.schema.json",
    "package-lock.json",
    "vitest.config.ts",
    "docs/src/content/docs/index.mdx",
    ".github/workflows/ci.yml",
  ])("runs everything when %s changed", (file) => {
    expect(selectTests(["src/a11y/core/url.ts", file], built)).toEqual({ all: true });
  });

  it("runs everything when nothing changed, rather than nothing", () => {
    expect(selectTests([], built)).toEqual({ all: true });
  });
});

describe("spawnsBuiltBin", () => {
  it.each([
    `join(root, "dist", "cli.js")`,
    `resolve(root, "dist", "docmeta.js")`,
    `new URL("../../../dist/cli.js", import.meta.url)`,
    "join(root, `dist`, `cli.js`)",
  ])("recognizes %s", (text) => {
    expect(spawnsBuiltBin(text)).toBe(true);
  });

  it.each([`from "ajv/dist/2020.js"`, `read("site/dist/guide/index.html")`])(
    "ignores %s",
    (text) => {
      expect(spawnsBuiltBin(text)).toBe(false);
    },
  );
});
