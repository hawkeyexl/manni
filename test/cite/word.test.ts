/**
 * Claims in Word documents (proposal 0138, PR 1): `add`, `check`, `update` and
 * `remove` on a page manni reads and never writes, a Word document as a
 * source, and the rest of the family leaving one alone.
 */
import { afterEach, describe, expect, it } from "vitest";
import { randomBytes } from "node:crypto";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { runAdd } from "../../src/cite/commands/add.js";
import { runCheck } from "../../src/cite/commands/check.js";
import { runHistory } from "../../src/cite/commands/history.js";
import { runRemove } from "../../src/cite/commands/remove.js";
import { runShow } from "../../src/cite/commands/show.js";
import { runUpdate } from "../../src/cite/commands/update.js";
import { gitClient } from "../../src/cite/core/git.js";
import { hashLines } from "../../src/cite/core/hash.js";
import { decryptSourcePath } from "../../src/cite/core/sources.js";
import { renderShowPretty } from "../../src/cite/reporters/pretty.js";
import { runKeyRotate } from "../../src/key/index.js";
import { runValidate } from "../../src/meta/commands/validate.js";
import type { CheckRun, ClaimEnd, SourceEnd } from "../../src/cite/types.js";
import { docx } from "../helpers/docx.js";
import { commitAll, gitAvailable, makeTempRepo, removeTempRepo } from "../helpers/temp-repo.js";

const KEY = "word-key-0123456789abcdef0123456789abcd";
const NEW = "word-new-key-0123456789abcdef0123456789";
const PAGE = "handbook/spec.docx";
const MANIFEST = "handbook/spec.citations.yaml";
const CONFIG = [
  "collections:",
  "  - name: site",
  '    paths: ["docs/**/*.md"]',
  "  - name: handbook",
  '    paths: ["handbook/**/*.docx"]',
  "    externalMetadata:",
  '      - file: "{page}.citations.yaml"',
  "        keys: [citations]",
  "",
].join("\n");
const TEXT = ["Service limits", "Requests time out after 30 seconds.", "Failed requests are retried."];

let dir: string | undefined;
afterEach(() => {
  removeTempRepo(dir);
  dir = undefined;
});

function put(rel: string, content: string | Buffer): void {
  const abs = join(dir ?? "", rel);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content);
}
const bytes = (rel: string): Buffer => readFileSync(join(dir ?? "", rel));

/** A repository with one Word page, one Markdown page and one source. */
function repo(opts: { init?: boolean; page?: Buffer; config?: string } = {}): string {
  dir = makeTempRepo({
    init: opts.init ?? false,
    files: {
      "manni.config.yaml": opts.config ?? CONFIG,
      "docs/a.md": "---\ntitle: a\n---\n\nText.\n",
      "lib/limits.ts": "// limits\nexport const TIMEOUT = 30;\n",
    },
  });
  put(PAGE, opts.page ?? docx(TEXT));
  return dir;
}

const env = {};
const base = () => ({ cwd: dir, env });
const add = (over: Partial<Parameters<typeof runAdd>[0]> = {}) =>
  runAdd({ page: PAGE, pageLines: { start: 2, end: 2 }, src: "lib/limits.ts:2", id: "timeout", ...base(), ...over });
const check = (over: Partial<Parameters<typeof runCheck>[0]> = {}): Promise<CheckRun> =>
  runCheck({ inputs: [], ...base(), ...over });

function ends(run: CheckRun, id = "timeout"): { claim: ClaimEnd; source: SourceEnd } {
  const found = run.pages.flatMap((p) => p.citations).find((c) => c.citation.id === id);
  if (found?.claim == null) throw new Error(`no claim ${id}`);
  return { claim: found.claim, source: found.source };
}

describe("add on a Word document", () => {
  it("writes the manifest, and leaves the document byte for byte", async () => {
    repo();
    const before = bytes(PAGE);
    const result = await add();
    expect(result.manifest?.file).toBe(MANIFEST);
    expect(result.citation.claim).toEqual({ lines: 2, integrity: hashLines("Requests time out after 30 seconds.") });
    expect(bytes(PAGE).equals(before)).toBe(true);
    const run = await check();
    expect(ends(run)).toMatchObject({ claim: { status: "current" }, source: { status: "current" } });
    expect(run.summary).toMatchObject({ files: 2, failed: 0 });
  });

  it("does not take a paragraph of dashes for frontmatter", async () => {
    repo({ page: docx(["---", "title: not metadata", "---", "Requests time out after 30 seconds."]) });
    const result = await add({ pageLines: { start: 4, end: 4 } });
    expect(result.citation.claim?.lines).toBe(4);
  });

  it.each([
    ["--marker", { marker: true }, "--marker writes into the page, and manni only reads handbook/spec.docx. Drop --marker."],
    ["a line past the end", { pageLines: { start: 9, end: 9 } }, "handbook/spec.docx:9 is past the end of the page (3 lines)."],
  ])("refuses %s", async (_name, over, message) => {
    repo();
    await expect(add(over)).rejects.toThrow(message);
  });

  it("refuses a document no collection keeps citations for", async () => {
    repo({ config: 'collections:\n  - name: site\n    paths: ["docs/**/*.md"]\n' });
    await expect(add()).rejects.toThrow(
      "handbook/spec.docx has nowhere to keep citations. Add a collection whose paths cover it and whose externalMetadata owns citations.",
    );
  });

  it("refuses a file that is not a Word document", async () => {
    repo({ page: Buffer.from("renamed text") });
    await expect(add()).rejects.toThrow("handbook/spec.docx is not a Word document manni can read.");
  });

  it("refuses one from stdin, whose bytes are already lost", async () => {
    repo();
    await expect(add({ page: "-", as: "docx", stdinContent: "PK" })).rejects.toThrow(
      "A Word document cannot be read from stdin. Pass its path.",
    );
  });

  it("quotes source lines set in a code style", async () => {
    repo({ page: docx(["export const TIMEOUT = 30;"], { code: true }) });
    await add({ pageLines: { start: 1, end: 1 }, quote: true });
    expect((await check()).summary.failed).toBe(0);
    await expect(add({ pageLines: { start: 1, end: 1 }, quote: true, id: "b", src: "lib/limits.ts:1" })).rejects.toThrow(
      "does not reproduce",
    );
  });
});

describe("check and update on a Word document, with no git", () => {
  it("holds through restyling", async () => {
    repo();
    await add();
    put(PAGE, docx(TEXT, { bold: true }));
    expect(ends(await check()).claim.status).toBe("current");
  });

  it("follows a sentence that moved, and repairs the entry alone", async () => {
    repo();
    await add();
    const moved = docx(["New first paragraph.", ...TEXT]);
    put(PAGE, moved);
    expect(ends(await check()).claim).toMatchObject({ status: "moved" });
    await runUpdate({ inputs: [PAGE], ...base() });
    expect(ends(await check()).claim).toMatchObject({ status: "current", fileLines: "3" });
    expect(bytes(PAGE).equals(moved)).toBe(true);
  });

  it("re-pins a reworded sentence over its own line, not the rest of the document", async () => {
    repo();
    await add();
    put(PAGE, docx(["Service limits", "Requests time out after 60 seconds.", "Failed requests are retried."]));
    expect(ends(await check()).claim.status).toBe("changed");
    await runUpdate({ inputs: [PAGE], accept: true, only: ["timeout"], ...base() });
    expect(bytes(MANIFEST).toString("utf8")).toContain(hashLines("Requests time out after 60 seconds."));
    expect(ends(await check()).claim).toMatchObject({ status: "current", fileLines: "2" });
  });

  it("removes an entry", async () => {
    repo();
    await add();
    const run = await runRemove({ inputs: [PAGE], only: ["timeout"], ...base() });
    expect(run.removed).toBe(1);
  });

  it("does not open a document nothing cites", async () => {
    repo();
    await add();
    put("handbook/locked.docx", "encrypted, or half saved");
    expect((await check()).summary).toMatchObject({ files: 3, failed: 0 });
  });

  it("stops on a cited document it can no longer read", async () => {
    repo();
    await add();
    put(PAGE, "damaged");
    await expect(check()).rejects.toThrow("handbook/spec.docx is not a Word document manni can read.");
  });
});

describe("a Word document as a source", () => {
  const cite = () =>
    runAdd({ page: "docs/a.md", pageLines: { start: 5, end: 5 }, src: `${PAGE}:2`, id: "timeout", ...base() });

  it("pins the text, not the archive", async () => {
    repo();
    const result = await cite();
    expect(result.citation.source.integrity).toBe(hashLines("Requests time out after 30 seconds."));
    expect(result.sourceLine).toBe("Requests time out after 30 seconds.");
    put(PAGE, docx(TEXT, { bold: true }));
    expect(ends(await check()).source.status).toBe("current");
    put(PAGE, docx(["Service limits", "Requests time out after 60 seconds."]));
    expect(ends(await check()).source.status).toBe("changed");
  });
});

describe.skipIf(!gitAvailable())("a Word document in git", () => {
  it("reads an earlier commit's text, for the baseline and the diff", async () => {
    const root = repo({ init: true });
    commitAll(root, "first");
    await add();
    commitAll(root, "cite it");
    put(PAGE, docx(["Service limits", "Everything about waiting was rewritten.", "Failed requests are retried."]));
    commitAll(root, "reword");
    const { claim } = ends(await check({ showDiff: true }));
    expect(claim).toMatchObject({ status: "changed", historyAvailable: true, commitsSince: ["reword"] });
    expect(claim.diff).toContain("-Requests time out after 30 seconds.");
  });

  it("shows a changed source's text, where git says only that a binary file differs", async () => {
    const root = repo({ init: true });
    commitAll(root, "first");
    await runAdd({ page: "docs/a.md", pageLines: { start: 5, end: 5 }, src: `${PAGE}:2`, id: "timeout", ...base() });
    put(PAGE, docx(["Service limits", "Requests time out after 60 seconds.", "Failed requests are retried."]));
    commitAll(root, "reword");
    const { source } = ends(await check({ showDiff: true }));
    expect(source).toMatchObject({ status: "changed", commitsSince: ["reword"] });
    expect(source.diff).toContain("+Requests time out after 60 seconds.");
  });

  it("is walked by history", async () => {
    const root = repo({ init: true });
    commitAll(root, "first");
    await add();
    commitAll(root, "cite it");
    put("lib/limits.ts", "// limits\nexport const TIMEOUT = 60;\n");
    commitAll(root, "raise the timeout");
    const run = await runHistory({ inputs: [PAGE], ...base() });
    expect(JSON.stringify(run)).toContain("raise the timeout");
  });
});

describe("the rest of the family", () => {
  it("leaves meta validate as it was, and still reports an entry whose page is gone", async () => {
    repo();
    const validate = () => runValidate({ inputs: [], cwd: dir });
    const before = await validate();
    await add();
    expect((await validate()).summary).toEqual(before.summary);
    rmSync(join(dir ?? "", PAGE));
    await expect(validate()).rejects.toThrow('names "handbook/spec.docx", which this run did not load');
  });

  it("rotates a source a Word document's manifest encrypts", async () => {
    repo({ config: `encryptionKey: ${KEY}\n${CONFIG}` });
    await add();
    await runKeyRotate({ inputs: [], to: NEW, ...base() });
    const token = /file: "?(~[A-Za-z0-9_-]+)/.exec(bytes(MANIFEST).toString("utf8"))?.[1] ?? "";
    expect(decryptSourcePath(token, NEW)).toBe("lib/limits.ts");
    expect(ends(await check()).source.status).toBe("current");
  });
});

describe("show", () => {
  it("numbers a Word document's lines, or the ones asked for", async () => {
    repo();
    const all = await runShow({ page: PAGE, cwd: dir });
    expect(all).toEqual({ page: PAGE, firstLine: 1, lines: TEXT });
    expect(renderShowPretty(all).split("\n").slice(0, 3)).toEqual([
      PAGE,
      "     1  Service limits",
      "     2  Requests time out after 30 seconds.",
    ]);
    expect(await runShow({ page: PAGE, lines: { start: 2, end: 3 }, cwd: dir })).toEqual({
      page: PAGE,
      firstLine: 2,
      lines: TEXT.slice(1),
    });
  });

  it("numbers a Markdown page by its file lines, and prints a source", async () => {
    repo();
    expect((await runShow({ page: "docs/a.md", lines: { start: 5, end: 5 }, cwd: dir })).lines).toEqual(["Text."]);
    expect((await runShow({ page: "lib/limits.ts", cwd: dir })).lines).toHaveLength(2);
  });

  it.each([
    ["a range past the end", { page: PAGE, lines: { start: 9, end: 9 } }, "handbook/spec.docx has 3 lines; line 9 is out of range."],
    ["a missing file", { page: "nope.docx" }, 'File not found: "nope.docx".'],
    ["a directory", { page: "handbook" }, "handbook is not a file. Name one file to show."],
    ["stdin with no format", { page: "-" }, "--as"],
    ["a Word document on stdin", { page: "-", as: "docx" }, "A Word document cannot be read from stdin. Pass its path."],
    ["an unknown format", { page: PAGE, as: "nope" }, 'Unknown format "nope".'],
  ])("refuses %s", async (_name, opts, message) => {
    repo();
    await expect(runShow({ ...opts, cwd: dir })).rejects.toThrow(message);
  });
});

describe.skipIf(!gitAvailable())("a Word document at a commit", () => {
  const SPEC = "specs/limits.docx";

  it("is read whole, however many pictures it holds", async () => {
    repo({ init: true, page: docx(TEXT, { media: randomBytes(33 * 1024 * 1024) }) });
    commitAll(dir ?? "", "a handbook of screenshots");
    expect(await gitClient(dir ?? "").showFile("HEAD", PAGE)).toEqual({ text: TEXT.join("\n") });
  });

  // Git LFS commits a pointer and puts the document in the working tree.
  it("that is not a readable document says nothing about the pin", async () => {
    repo({ init: true });
    const pointer = (n: number): string => `version https://git-lfs.github.com/spec/v1\nsize ${String(n)}\n`;
    put(PAGE, pointer(1));
    put(SPEC, pointer(1));
    commitAll(dir ?? "", "pointers");
    put(PAGE, docx(TEXT));
    put(SPEC, docx(["The timeout is 30."]));
    await add({ src: `${SPEC}:1` });
    put(PAGE, docx(["Service limits", "Requests time out after 60 seconds."]));
    put(SPEC, docx(["The timeout is 60."]));
    const { claim, source } = ends(await check());
    expect(source).toMatchObject({ status: "changed" });
    expect(source.historyAvailable).toBeUndefined();
    expect(source.truncatedSearch).toBeUndefined();
    expect(claim).toMatchObject({ status: "changed" });
    expect(claim.historyAvailable).toBeUndefined();
  });

  it("that is not a readable document is walked past, to the commit that held the claim", async () => {
    repo({ init: true });
    // The baseline is the commit that last touched the page, not the entry.
    const held = commitAll(dir ?? "", "first");
    await add();
    commitAll(dir ?? "", "cite it");
    put(PAGE, "version https://git-lfs.github.com/spec/v1\nsize 1\n");
    commitAll(dir ?? "", "move to LFS");
    put(PAGE, docx(["Service limits", "Requests time out after 60 seconds."]));
    const { claim } = ends(await check());
    expect(claim).toMatchObject({ status: "changed", historyAvailable: true, commitsSince: ["move to LFS"] });
    expect(held.startsWith(claim.commitSha ?? "none")).toBe(true);
  });
});
