/**
 * Encrypted claim hashes (proposal 0138, decision 11). The author asks for
 * one, and nothing else ever makes one. The hash's prefix then records the
 * choice, so `check`, `update` and `key rotate` need no setting.
 */
import { afterEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";
import { parse as parseYaml } from "yaml";
import { runAdd } from "../../src/cite/commands/add.js";
import { runCheck } from "../../src/cite/commands/check.js";
import { runUpdate } from "../../src/cite/commands/update.js";
import { hashLines } from "../../src/cite/core/hash.js";
import { validateEntry } from "../../src/cite/core/page.js";
import { publicCitation } from "../../src/cite/reporters/json.js";
import { runKeyRotate } from "../../src/key/index.js";
import { renderRotatePretty } from "../../src/key/reporters/pretty.js";
import { isEncryptedValue } from "../../src/shared/encryption.js";
import type { AddOptions, Citation, CitationResult } from "../../src/cite/types.js";
import { docx } from "../helpers/docx.js";
import { commitAll, gitAvailable, makeTempRepo, removeTempRepo } from "../helpers/temp-repo.js";

const KEY = "claim-key-0123456789abcdef0123456789abc";
const NEW = "claim-new-key-0123456789abcdef012345678";
const WORD = "handbook/spec.docx";
const PAGE = "docs/a.md";
const SENTENCE = "Requests time out after 30 seconds.";
const TEXT = ["Service limits", SENTENCE, "Failed requests are retried."];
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

let dir = "";
afterEach(() => {
  removeTempRepo(dir === "" ? undefined : dir);
  dir = "";
});
function put(rel: string, content: string | Buffer): void {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), content);
}
const text = (rel: string): string => readFileSync(join(dir, rel), "utf8");

/** `key` puts the encryption key in the config, as `manni key set` does. */
function repo(opts: { key?: string; init?: boolean } = {}): void {
  dir = makeTempRepo({
    init: opts.init ?? false,
    files: {
      "manni.config.yaml": (opts.key === undefined ? "" : `encryptionKey: ${opts.key}\n`) + CONFIG,
      [PAGE]: `---\ntitle: a\n---\n\n${SENTENCE}\n`,
      "lib/limits.ts": "// limits\nexport const TIMEOUT = 30;\n",
    },
  });
  put(WORD, docx(TEXT));
}
const add = (over: Partial<AddOptions> = {}) =>
  runAdd({ page: WORD, pageLines: { start: 2, end: 2 }, src: "lib/limits.ts:2", id: "timeout", cwd: dir, env: {}, ...over });
const check = async (): Promise<{ result: CitationResult; findings: { rule: string; message: string }[]; failed: number }> => {
  const run = await runCheck({ inputs: [], cwd: dir, env: {} });
  const page = run.pages.find((p) => p.citations.length > 0);
  const [result] = page?.citations ?? [];
  if (page === undefined || result === undefined) throw new Error("no citation");
  return { result, findings: page.findings, failed: run.summary.failed };
};
const update = (over: Partial<Parameters<typeof runUpdate>[0]> = {}) =>
  runUpdate({ inputs: [], cwd: dir, env: {}, ...over });
const stored = (): Citation => {
  const manifest = parseYaml(text("handbook/spec.citations.yaml")) as Record<string, { citations: Citation[] }>;
  const [entry] = manifest[WORD]?.citations ?? [];
  if (entry === undefined) throw new Error("no entry");
  return entry;
};
const PLAIN = hashLines(SENTENCE);
const KEYED = hashLines(SENTENCE, KEY);
/** Removes the key from the config, as a checkout without the secret has it. */
const dropKey = (): void => {
  put("manni.config.yaml", CONFIG);
};

describe("add", () => {
  // Each row: the flags, whether there is a key, and which ends come out encrypted.
  it.each([
    [{}, false, { claim: false, source: false }],
    [{}, true, { claim: false, source: true }],
    [{ encryptClaim: true }, true, { claim: true, source: true }],
    [{ encrypt: true }, true, { claim: false, source: true }],
    [{ encrypt: false }, true, { claim: false, source: false }],
    [{ encrypt: false }, false, { claim: false, source: false }],
    [{ encryptClaim: true, encrypt: false }, true, { claim: true, source: false }],
  ])("%j with a key: %s", async (flags, key, want) => {
    repo(key ? { key: KEY } : {});
    const { citation } = await add(flags);
    expect(citation.claim?.integrity).toBe(want.claim ? KEYED : PLAIN);
    expect(isEncryptedValue(citation.source.file)).toBe(want.source);
    expect((await check()).findings).toEqual([]);
  });

  it("offers to create a key, and leaves the source plain when only the claim asked", async () => {
    repo();
    const asked: string[] = [];
    const { citation } = await add({
      encryptClaim: true,
      onNotice: (message) => asked.push(message),
      confirm: () => Promise.resolve(true),
    });
    expect(asked).toContain("The claim at handbook/spec.docx:2 must be encrypted, and no encryption key is available.");
    expect(citation.claim?.integrity).toMatch(/^hmac-sha256-/);
    expect(citation.source.file).toBe("lib/limits.ts");
    expect((await check()).findings).toEqual([]);
  });

  it("refuses where nobody can answer, and writes nothing", async () => {
    repo();
    await expect(add({ encryptClaim: true })).rejects.toThrow(
      "The claim at handbook/spec.docx:2 must be encrypted, and no encryption key is available. Run `manni key set`, or set MANNI_ENCRYPTION_KEY.",
    );
    expect(() => text("handbook/spec.citations.yaml")).toThrow();
  });

  it("works on a Markdown page's frontmatter, with lines and with a marker", async () => {
    repo({ key: KEY });
    const at = { page: PAGE, pageLines: { start: 5, end: 5 }, encryptClaim: true };
    expect((await add(at)).citation.claim?.integrity).toBe(KEYED);
    const line = text(PAGE).split("\n").indexOf(SENTENCE) + 1;
    const marked = await add({ ...at, id: "marked", marker: true, pageLines: { start: line, end: line } });
    expect(marked.citation.claim).toEqual({ integrity: KEYED });
    expect((await check()).findings).toEqual([]);
  });

  it("refuses a bare pin and a pointer, which have no lines to hash", async () => {
    repo({ key: KEY });
    await expect(add({ pageLines: undefined, encryptClaim: true })).rejects.toThrow(
      "--encrypt-claim needs the claim's lines: handbook/spec.docx:L.",
    );
  });
});

describe("check and update", () => {
  it("reports a claim it has no key for, and never touches it", async () => {
    repo({ key: KEY });
    await add({ encryptClaim: true, encrypt: false });
    dropKey();
    const { result, findings, failed } = await check();
    expect(result.claim).toMatchObject({ status: "missing", missingReason: "no-key" });
    expect(result.source.status).toBe("current");
    expect(findings).toMatchObject([
      {
        rule: "claim-missing",
        severity: "warning",
        message:
          "timeout: no encryption key is available to check this claim. Set MANNI_ENCRYPTION_KEY, or encryptionKey: at the top of manni.config.yaml.",
      },
    ]);
    expect(failed).toBe(0);
    expect(publicCitation(result).claim).toMatchObject({ status: "missing", missingReason: "no-key" });
    await update({ accept: true, only: ["timeout"] });
    expect(stored().claim?.integrity).toBe(KEYED);
  });

  it("follows a moved sentence, and keeps the hash encrypted", async () => {
    repo({ key: KEY });
    await add({ encryptClaim: true, encrypt: false });
    put(WORD, docx(["First.", ...TEXT]));
    expect((await check()).result.claim?.status).toBe("moved");
    await update();
    expect(stored().claim).toEqual({ lines: 3, integrity: KEYED });
  });

  it("re-pins an edited sentence under the key, once it is named", async () => {
    repo({ key: KEY });
    await add({ encryptClaim: true, encrypt: false });
    put(WORD, docx(["Service limits", "Requests time out after 60 seconds."]));
    const { findings } = await check();
    expect(findings[0]?.message).toMatch(/If the key was rotated, update MANNI_ENCRYPTION_KEY\.$/);
    const blanket = await update({ accept: true });
    expect(JSON.stringify(blanket)).toContain("so the key may be the wrong one. Re-run with --only timeout");
    expect(stored().claim?.integrity).toBe(KEYED);
    await update({ accept: true, only: ["timeout"] });
    expect(stored().claim?.integrity).toBe(hashLines("Requests time out after 60 seconds.", KEY));
    expect(stored().source.file).toBe("lib/limits.ts");
  });

  it("does not let a wrong key re-pin every claim", async () => {
    repo({ key: KEY });
    await add({ encryptClaim: true, encrypt: false });
    put("manni.config.yaml", `encryptionKey: ${NEW}\n${CONFIG}`);
    expect((await check()).result.claim?.status).toBe("changed");
    await update({ accept: true });
    expect(stored().claim?.integrity).toBe(KEYED);
  });

  const EDITED = docx(["Service limits", "Requests time out after 60 seconds."]);
  /** What Git LFS commits in place of a document. `n` tells two apart. */
  const pointer = (n: number): string => `version https://git-lfs.github.com/spec/v1\nsize ${String(n)}\n`;

  // A version nobody can read must not hide that older ones are missing.
  it.skipIf(!gitAvailable()).each([
    ["a readable version", EDITED],
    ["a pointer", pointer(1)],
  ])("in a shallow clone holding %s, names the missing history and not the key", async (_, committed) => {
    repo({ key: KEY, init: true });
    commitAll(dir, "first");
    await add({ encryptClaim: true, encrypt: false });
    commitAll(dir, "cite it");
    put(WORD, committed);
    commitAll(dir, "reword");
    const full = dir;
    dir = mkdtempSync(join(tmpdir(), "manni-shallow-"));
    execFileSync("git", ["clone", "-q", "--depth", "1", pathToFileURL(full).href, dir], { stdio: "pipe" });
    put(WORD, EDITED);
    try {
      const { result, findings } = await check();
      expect(result.claim).toMatchObject({ status: "changed", historyAvailable: false });
      expect(findings[0]?.message).toContain("history unavailable; fetch-depth: 0");
      expect(findings[0]?.message).not.toContain("MANNI_ENCRYPTION_KEY");
      const blanket = JSON.stringify(await update({ accept: true }));
      expect(blanket).toContain("Not re-pinned: the page's history is cut short, so nothing confirms this encrypted hash. In a shallow clone, fetch it all with fetch-depth: 0. Re-run with --only timeout");
      expect(blanket).not.toContain("wrong one");
      expect(stored().claim?.integrity).toBe(KEYED);
    } finally {
      removeTempRepo(full);
    }
  });

  it.skipIf(!gitAvailable())("where no version can be read, names that and not the key", async () => {
    repo({ key: KEY, init: true });
    put(WORD, pointer(1));
    commitAll(dir, "a pointer");
    put(WORD, docx(TEXT));
    await add({ encryptClaim: true, encrypt: false });
    // That version is older than the citation, so it could not have held it.
    put(WORD, EDITED);
    expect((await check()).findings[0]?.message).toContain("MANNI_ENCRYPTION_KEY");
    put(WORD, pointer(2));
    commitAll(dir, "cite it");
    put(WORD, EDITED);
    expect((await check()).findings[0]?.message).not.toContain("MANNI_ENCRYPTION_KEY");
    const blanket = JSON.stringify(await update({ accept: true }));
    expect(blanket).toContain("Not re-pinned: a version of the page cannot be read, so nothing confirms this encrypted hash. Re-run with --only timeout");
    expect(stored().claim?.integrity).toBe(KEYED);
  });

  it.skipIf(!gitAvailable())("finds the baseline in git, so a confirmed edit needs no name", async () => {
    repo({ key: KEY, init: true });
    put(WORD, docx(["Service limits", `${SENTENCE} Then retry.`]));
    commitAll(dir, "first");
    await add({ encryptClaim: true, encrypt: false });
    commitAll(dir, "cite it");
    const edited = "Requests time out after 60 seconds. Then retry.";
    put(WORD, docx(["Service limits", edited]));
    commitAll(dir, "reword");
    const { result, findings } = await check();
    expect(result.claim).toMatchObject({ status: "changed", commitsSince: ["reword"] });
    expect(findings[0]?.message).not.toContain("rotated");
    await update({ accept: true });
    expect(stored().claim?.integrity).toBe(hashLines(edited, KEY));
  });
});

describe("key rotate", () => {
  const rotate = () => runKeyRotate({ inputs: [], to: NEW, cwd: dir, env: {} });

  it("re-keys a claim beside a plain source, and one beside an encrypted source", async () => {
    repo({ key: KEY });
    await add({ encryptClaim: true, encrypt: false });
    await add({ encryptClaim: true, id: "second", pageLines: { start: 3, end: 3 } });
    const run = await rotate();
    expect(run).toMatchObject({ exitCode: 0, skipped: 0, reencrypted: 3 });
    expect(run.pages[0]?.rewritten[0]).toMatchObject({ kind: "citation", id: "timeout", end: "claim", from: KEYED });
    expect(renderRotatePretty(run, { color: false })).toMatch(
      /handbook\/spec\.docx: timeout claim {2}hmac-sha256-[0-9a-f]{8}… -> hmac-sha256-[0-9a-f]{8}…/,
    );
    expect(stored().claim?.integrity).toBe(hashLines(SENTENCE, NEW));
    expect((await check()).findings).toEqual([]);
  });

  it("re-keys a claim in a page's own frontmatter", async () => {
    repo({ key: KEY });
    await add({ page: PAGE, pageLines: { start: 5, end: 5 }, encryptClaim: true, encrypt: false });
    expect((await rotate()).exitCode).toBe(0);
    expect(text(PAGE)).toContain(hashLines(SENTENCE, NEW));
    expect((await check()).findings).toEqual([]);
  });

  it("writes nothing when a claim no longer holds", async () => {
    repo({ key: KEY });
    await add({ encryptClaim: true, encrypt: false });
    put(WORD, docx(["Service limits", "Rewritten."]));
    const run = await rotate();
    expect(run).toMatchObject({ exitCode: 1, skipped: 1, keyWritten: false });
    expect(run.pages[0]?.skipped[0]?.message).toBe("changed; run `manni cite update --accept` before rotating");
    expect(stored().claim?.integrity).toBe(KEYED);
    expect(text("manni.config.yaml")).toContain(KEY);
  });

  it.skipIf(!gitAvailable())("keeps a changed claim exactly as changed, from the version that held it", async () => {
    repo({ key: KEY, init: true });
    commitAll(dir, "first");
    await add({ encryptClaim: true, encrypt: false });
    commitAll(dir, "cite it");
    put(WORD, docx(["Service limits", "Rewritten."]));
    commitAll(dir, "reword");
    expect((await rotate()).exitCode).toBe(0);
    expect(stored().claim?.integrity).toBe(hashLines(SENTENCE, NEW));
    expect((await check()).result.claim?.status).toBe("changed");
  });
});

describe("the vocabulary", () => {
  const source = { file: "lib/a.ts", integrity: PLAIN };
  it("takes an encrypted hash beside lines, and never beside a pointer", () => {
    expect(validateEntry({ claim: { lines: 2, integrity: KEYED }, source })).toBeUndefined();
    expect(validateEntry({ claim: { pointer: "/pains/0", integrity: PLAIN }, source }, true)).toBeUndefined();
    expect(validateEntry({ claim: { pointer: "/pains/0", integrity: KEYED }, source }, true)).toBeDefined();
    expect(validateEntry({ claim: { pointer: "/pains/0", integrity: PLAIN }, source })).toBeDefined();
  });
});
