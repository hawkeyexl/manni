/**
 * Readers of the operator's own (proposal 0138): `tools.<name>.command`, for a
 * file extension and for a system, through every command that reads a page.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse as parseYaml } from "yaml";
import { runAdd } from "../../src/cite/commands/add.js";
import { runCheck } from "../../src/cite/commands/check.js";
import { runHistory } from "../../src/cite/commands/history.js";
import { runRemove } from "../../src/cite/commands/remove.js";
import { runShow } from "../../src/cite/commands/show.js";
import { runUpdate } from "../../src/cite/commands/update.js";
import { hashLines } from "../../src/cite/core/hash.js";
import { renderShowPretty } from "../../src/cite/reporters/pretty.js";
import type { AddOptions, AddResult, CheckOptions, CheckRun, Citation } from "../../src/cite/types.js";
import { runFamilyCheck } from "../../src/family/commands/check.js";
import { runStatus } from "../../src/family/commands/status.js";
import { runKeyRotate } from "../../src/key/index.js";
import { runValidate } from "../../src/meta/commands/validate.js";
import { docx } from "../helpers/docx.js";
import { odt } from "../helpers/odt.js";
import { commitAll, gitAvailable, makeTempRepo, removeTempRepo } from "../helpers/temp-repo.js";

/** Fixed test keys. Never real ones. */
const KEY = "readers-key-0123456789abcdef0123456789";
const NEXT = "readers-next-0123456789abcdef012345678";
const READER = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "cite", "readers", "read.mjs").replace(/\\/g, "/");
const ODT = "handbook/spec.odt";
const NOTION = "notion:1f0c9d2e";
const TEXT = ["Service limits", "Requests time out after 30 seconds.", "Failed requests are retried."];
const CLAIM = "Requests time out after 30 seconds.";

let dir = "";
const put = (rel: string, content: string | Buffer): void => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), content);
};
const text = (rel: string): string => readFileSync(join(dir, rel), "utf8");
const command = `[node, "${READER}", "{input}"]`;
const config = (tools = `  odt:\n    command: ${command}\n  notion:\n    command: ${command}\n`): string =>
  `tools:\n${tools}collections:\n  - name: site\n    paths: ["docs/**/*.md"]\n  - name: handbook\n    paths: ["handbook/**"]\n    externalMetadata:\n      - file: "{page}.citations.yaml"\n        keys: [citations]\n  - name: wiki\n    paths: ["notion:**"]\n    externalMetadata:\n      - file: wiki.citations.yaml\n        keys: [citations]\n`;

beforeEach(() => {
  dir = makeTempRepo({
    init: gitAvailable(),
    files: {
      "manni.config.yaml": config(),
      "docs/a.md": "---\ntitle: a\n---\n\nText.\n",
      "lib/limits.ts": "// limits\nexport const TIMEOUT = 30;\nexport const RETRIES = 3;\n",
      "wiki.citations.yaml": "{}\n",
      "pages/1f0c9d2e.txt": `${TEXT.join("\n")}\n`,
    },
  });
  put(ODT, odt(TEXT));
  if (gitAvailable()) commitAll(dir, "start");
});
afterEach(() => {
  removeTempRepo(dir);
});

const add = (page: string, over: Partial<AddOptions> = {}): Promise<AddResult> =>
  runAdd({ cwd: dir, page, pageLines: { start: 2, end: 2 }, src: "lib/limits.ts:2", id: "timeout", env: {}, ...over });
const check = (over: Partial<CheckOptions> = {}): Promise<CheckRun> => runCheck({ cwd: dir, inputs: [], env: {}, ...over });
const ends = (run: CheckRun, page: string): string[] =>
  run.pages.filter((p) => p.file === page).flatMap((p) => p.citations.map((c) => `${String(c.claim?.status)}/${c.source.status}`));
const entry = (page: string): Citation | undefined => {
  const file = page === ODT ? "handbook/spec.citations.yaml" : "wiki.citations.yaml";
  return (parseYaml(text(file)) as Record<string, { citations: Citation[] }> | null)?.[page]?.citations[0];
};
const refusal = async (run: Promise<unknown>): Promise<string> =>
  run.then(
    () => "no refusal",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );
/** The page, edited to say 60 seconds. */
const edit = (page: string, lines = ["Service limits", "Requests time out after 60 seconds.", "Failed requests are retried."]): void => {
  if (page === ODT) put(ODT, odt(lines));
  else put("pages/1f0c9d2e.txt", `${lines.join("\n")}\n`);
};

describe.each([
  ["an .odt file", ODT, "odt"],
  ["a page in a system", NOTION, "notion"],
])("a reader's command, on %s", (_, page, reader) => {
  it("prints the page a line per block, without its blank lines", async () => {
    const shown = await runShow({ cwd: dir, env: {}, page });
    expect(renderShowPretty(shown)).toBe(
      [page, "     1  Service limits", `     2  ${CLAIM}`, "     3  Failed requests are retried."].join("\n"),
    );
  });

  it("pins, checks, repairs and removes a claim, and never writes the page", async () => {
    const before = readFileSync(join(dir, ODT));
    await add(page);
    expect(entry(page)?.claim).toEqual({ lines: 2, integrity: hashLines(CLAIM) });
    expect(ends(await check(), page)).toEqual(["current/current"]);
    expect(ends(await check({ inputs: [page] }), page)).toEqual(["current/current"]);
    expect(readFileSync(join(dir, ODT)).equals(before)).toBe(true);

    edit(page, ["New first line.", ...TEXT]);
    expect(ends(await check(), page)).toEqual(["moved/current"]);
    await runUpdate({ cwd: dir, inputs: [page], env: {} });
    expect(entry(page)?.claim?.lines).toBe(3);

    edit(page);
    const notices: string[] = [];
    const run = await check({ onNotice: (m) => notices.push(m) });
    expect(ends(run, page)).toEqual(["changed/current"]);
    expect(notices).toEqual([
      `${reader} keeps no earlier versions manni can read, so its pages are checked without history: no reanchored claims, no diffs.`,
    ]);
    expect(run.pages.find((p) => p.file === page)?.findings[0]?.message).toContain("has changed since it was pinned.");

    await runRemove({ cwd: dir, inputs: [page], only: ["timeout"], env: {} });
    expect(entry(page)).toBeUndefined();
  });

  it("re-keys an encrypted claim", async () => {
    await add(page, { env: { MANNI_ENCRYPTION_KEY: KEY }, encrypt: false, encryptClaim: true });
    const run = await runKeyRotate({ cwd: dir, inputs: [], to: NEXT, env: { MANNI_ENCRYPTION_KEY: KEY } });
    expect(run.exitCode).toBe(0);
    expect(entry(page)?.claim?.integrity).toBe(hashLines(CLAIM, NEXT));
  });

  it("stops the run when the command fails or prints nothing", async () => {
    await add(page);
    const failing = (script: string): string => config(`  ${reader}:\n    command: [node, -e, "${script}", "{input}"]\n  ${reader === "odt" ? "notion" : "odt"}:\n    command: ${command}\n`);
    put("manni.config.yaml", failing("console.error('no such page'); process.exit(4)"));
    expect(await refusal(check())).toBe(`${page}: node -e console.error('no such page'); process.exit(4) exited 4: no such page`);
    put("manni.config.yaml", failing("console.log(' ')"));
    expect(await refusal(check())).toBe(`${page}: node -e console.log(' ') printed no text.`);
  });
});

describe("a reader's command", () => {
  it("runs without a shell, from the config's directory", async () => {
    put("manni.config.yaml", config(`  odt:\n    command: [node, -p, "process.cwd() + '\\\\n' + process.argv[1]", "{input}"]\n  notion:\n    command: ${command}\n`));
    put("handbook/a & echo b.odt", odt(TEXT));
    const shown = await runShow({ cwd: join(dir, "docs"), configPath: "../manni.config.yaml", env: {}, page: "../handbook/a & echo b.odt" });
    expect(shown.lines).toHaveLength(2);
    expect(realpathSync(shown.lines[0] ?? "")).toBe(realpathSync(dir));
    expect(shown.lines[1]).toMatch(/a & echo b\.odt$/);
  });

  it("takes its extension in any case, and only for a page something cites", async () => {
    put("handbook/OTHER.ODT", "not a document");
    expect(ends(await check(), "handbook/OTHER.ODT")).toEqual([]);
    put("handbook/BIG.ODT", odt(TEXT));
    expect((await runShow({ cwd: dir, env: {}, page: "handbook/BIG.ODT" })).lines).toHaveLength(3);
  });

  it("replaces the built-in Word reader", async () => {
    put("handbook/spec.docx", docx(TEXT));
    expect((await runShow({ cwd: dir, env: {}, page: "handbook/spec.docx" })).lines).toEqual(TEXT);
    put("manni.config.yaml", config(`  docx:\n    command: [node, -p, "'From my own reader. ' + process.argv[1].length * 0", "{input}"]\n  notion:\n    command: ${command}\n`));
    expect((await runShow({ cwd: dir, env: {}, page: "handbook/spec.docx" })).lines).toEqual(["From my own reader. 0"]);
  });

  it("reads a file under --offline, and asks a system for nothing", async () => {
    await add(ODT);
    await add(NOTION);
    const run = await check({ offline: true });
    expect(ends(run, ODT)).toEqual(["current/current"]);
    expect(ends(run, NOTION)).toEqual(["skipped/current"]);
  });

  it("says a file that is not there is not there", async () => {
    expect(await refusal(runShow({ cwd: dir, env: {}, page: "handbook/nope.odt" }))).toBe(
      'File not found: "handbook/nope.odt". Check the path. Named paths resolve from the working directory.',
    );
  });

  it.skipIf(!gitAvailable())("is left out of cite history, which walks git", async () => {
    await add(ODT);
    commitAll(dir, "cite it");
    const notices: string[] = [];
    await runHistory({ cwd: dir, inputs: [], env: {}, onNotice: (m) => notices.push(m) });
    expect(notices).toContain(`cite history walks git, so 1 page is left out: ${ODT}.`);
  });

  it("leaves the rest of the family alone, and is not started by status or remove", async () => {
    await add(ODT);
    expect((await runValidate({ cwd: dir, inputs: [] })).summary.files).toBe(1);
    const run = await runFamilyCheck({ cwd: dir, scope: { kind: "all" } });
    expect(run.checks.filter((c) => c.status === "error")).toEqual([]);
    // A command that cannot run, so anything that starts it fails.
    put("manni.config.yaml", config().replaceAll("[node,", "[no-such-program,"));
    expect(await refusal(check())).toMatch(/^handbook\/spec\.odt: no-such-program .* could not start: /);
    expect((await runStatus({ cwd: dir })).domains.find((d) => d.name === "cite")?.reason).toBe("1 page carries citations");
    expect((await runRemove({ cwd: dir, inputs: [ODT], only: ["timeout"], env: {} })).removed).toBe(1);
  });

  it.each([
    ["odt", odt(TEXT)],
    ["docx", docx(TEXT)],
  ])("manni check runs cite alone where every collection holds .%s files", async (extension, bytes) => {
    const all = config();
    const page = `handbook/only.${extension}`;
    put(page, bytes);
    put("manni.config.yaml", `${all.slice(0, all.indexOf("collections:"))}collections:\n  - name: handbook\n    paths: ["handbook/**/*.${extension}"]\n    externalMetadata:\n      - file: "{page}.citations.yaml"\n        keys: [citations]\n`);
    await add(page);
    const run = await runFamilyCheck({ cwd: dir, scope: { kind: "all" } });
    expect(run.checks.map((c) => c.status)).toEqual(run.checks.map((c) => (c.command === "cite check" ? "pass" : "skipped")));
  });

  it("still reports an entry whose file is gone", async () => {
    put("handbook/gone.citations.yaml", "handbook/gone.odt:\n  citations: []\n");
    expect(await refusal(runValidate({ cwd: dir, inputs: [] }))).toContain("gone.odt");
  });
});
