/**
 * Word documents against the built `dist/cli.js` (proposal 0138, PR 1): the
 * lines `show` prints, the round trip through `add` and `check`, and each
 * refusal's exact stderr line and exit code.
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { docx } from "../helpers/docx.js";
import { makeTempRepo, removeTempRepo } from "../helpers/temp-repo.js";

const manni = resolve(dirname(fileURLToPath(import.meta.url)), "..", "..", "dist", "cli.js");
const PAGE = "handbook/spec.docx";

let dir = "";
beforeEach(() => {
  dir = makeTempRepo({
    init: false,
    files: {
      "manni.config.yaml":
        'collections:\n  - name: handbook\n    paths: ["handbook/**/*.docx"]\n    externalMetadata:\n      - file: "{page}.citations.yaml"\n        keys: [citations]\n',
      "lib/limits.ts": "// limits\nexport const TIMEOUT = 30;\n",
    },
  });
  mkdirSync(join(dir, "handbook"));
  writeFileSync(join(dir, PAGE), docx(["Service limits", "Requests time out after 30 seconds."]));
});
afterEach(() => {
  removeTempRepo(dir);
});

function run(args: string[]): { status: number | null; stdout: string; stderr: string } {
  const { MANNI_ENCRYPTION_KEY: _key, ...env } = process.env;
  const r = spawnSync(process.execPath, [manni, "cite", ...args], { cwd: dir, encoding: "utf8", input: "", env });
  return { status: r.status, stdout: r.stdout, stderr: r.stderr };
}

describe("manni cite, on a Word document (built bin)", () => {
  it("show prints the lines, and -f json the same ones", () => {
    expect(run(["show", PAGE])).toEqual({
      status: 0,
      stdout: `${PAGE}\n     1  Service limits\n     2  Requests time out after 30 seconds.\n`,
      stderr: "",
    });
    const json = run(["show", `${PAGE}:2`, "-f", "json"]);
    expect(JSON.parse(json.stdout)).toEqual({
      page: PAGE,
      firstLine: 2,
      lines: ["Requests time out after 30 seconds."],
    });
  });

  it("add, then check, then a changed source fails", () => {
    const added = run(["add", `${PAGE}:2`, "lib/limits.ts:2", "--id", "timeout"]);
    expect(added.stdout).toContain(`${PAGE}: added timeout to handbook/spec.citations.yaml:`);
    expect(run(["check"]).status).toBe(0);
    writeFileSync(join(dir, "lib/limits.ts"), "// limits\nexport const TIMEOUT = 60;\n");
    const failed = run(["check"]);
    expect(failed.status).toBe(1);
    expect(failed.stdout).toContain("lib/limits.ts:2 changed");
  });

  it.each([
    [["show", `${PAGE}:9`], `${PAGE} has 2 lines; line 9 is out of range.`],
    [["show", "handbook"], "handbook is not a file. Name one file to show."],
    [["show", "-", "--as", "docx"], "A Word document cannot be read from stdin. Pass its path."],
    [["show", PAGE, "-f", "sarif"], 'Unknown --format "sarif". Use pretty or json.'],
    [
      ["add", `${PAGE}:2`, "lib/limits.ts:2", "--id", "t", "--marker"],
      `--marker writes into the page, and manni only reads ${PAGE}. Drop --marker.`,
    ],
    [
      ["add", `${PAGE}:2`, "lib/limits.ts:2", "--no-config"],
      `${PAGE} has nowhere to keep citations. Add a collection whose paths cover it and whose externalMetadata owns citations.`,
    ],
  ])("%j exits 2", (args, message) => {
    const r = run(args);
    expect(r.status).toBe(2);
    expect(r.stderr.trimEnd().split("\n").at(-1)).toBe(`manni: ${message}`);
  });
});
