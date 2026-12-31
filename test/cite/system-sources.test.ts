/**
 * Pages in another system, and files a reader's command takes, as sources
 * (proposal 0138). A Markdown page makes the claim, and what it rests on is
 * elsewhere. Confluence is a local stand-in, so no test uses the network.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { runAdd } from "../../src/cite/commands/add.js";
import { runCheck } from "../../src/cite/commands/check.js";
import { runHistory } from "../../src/cite/commands/history.js";
import { runUpdate } from "../../src/cite/commands/update.js";
import { hashLines } from "../../src/cite/core/hash.js";
import { readPage } from "../../src/cite/core/page.js";
import { decryptSourcePath } from "../../src/cite/core/sources.js";
import { renderCheckGithub } from "../../src/cite/reporters/github.js";
import { renderCheckJson } from "../../src/cite/reporters/json.js";
import { renderCheckPretty } from "../../src/cite/reporters/pretty.js";
import type { AddOptions, AddResult, CheckOptions, CheckRun, Citation, CitationFinding, SourceEnd } from "../../src/cite/types.js";
import { runKeyRotate } from "../../src/key/index.js";
import { TOKEN, fakeConfluence, type FakeSite } from "../helpers/confluence.js";
import { odt } from "../helpers/odt.js";
import { commitAll, gitAvailable, makeTempRepo, removeTempRepo } from "../helpers/temp-repo.js";

/** Fixed test keys. Never real ones. */
const KEY = "sources-key-0123456789abcdef0123456789";
const NEXT = "sources-next-0123456789abcdef012345678";
const READER = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "cite", "readers", "read.mjs").replace(/\\/g, "/");
const PAGE = "docs/limits.md";
const CLAIM = "The limit is sixty requests a minute.";
const FACT = "Free accounts get 60 requests a minute.";
const body = (n: number): string => `<h2>Plans</h2><p>Free accounts get ${String(n)} requests a minute.</p><p>Team accounts get 600.</p>`;

let site: FakeSite;
let dir = "";
const put = (rel: string, content: string | Buffer): void => {
  mkdirSync(dirname(join(dir, rel)), { recursive: true });
  writeFileSync(join(dir, rel), content);
};
const text = (rel: string): string => readFileSync(join(dir, rel), "utf8");
const env = (extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => ({ CONFLUENCE_TOKEN: TOKEN, ...extra });

beforeEach(async () => {
  site = await fakeConfluence({ "12345": { title: "Plans", versions: [body(30), body(45), body(60)] } });
  const command = `[node, "${READER}", "{input}"]`;
  dir = makeTempRepo({
    init: gitAvailable(),
    files: {
      "manni.config.yaml": `tools:\n  confluence:\n    url: ${site.url}\n    tokenEnv: CONFLUENCE_TOKEN\n  odt:\n    command: ${command}\n  notion:\n    command: ${command}\ncollections:\n  - name: site\n    paths: ["docs/**/*.md"]\n`,
      [PAGE]: `---\ntitle: Limits\n---\n\n# Limits\n\n${CLAIM}\n`,
      "pages/1f0c9d2e.txt": `Plans\n${FACT}\n`,
    },
  });
  put("specs/plans.odt", odt(["Plans", FACT]));
  if (gitAvailable()) commitAll(dir, "start");
});
afterEach(async () => {
  removeTempRepo(dir);
  await site.close();
});

const add = (src: string, over: Partial<AddOptions> = {}): Promise<AddResult> =>
  runAdd({ cwd: dir, page: PAGE, pageLines: { start: 7, end: 7 }, src, id: "limit", env: env(), ...over });
const check = (over: Partial<CheckOptions> = {}): Promise<CheckRun> => runCheck({ cwd: dir, inputs: [], env: env(), ...over });
const update = (over: Partial<Parameters<typeof runUpdate>[0]> = {}): ReturnType<typeof runUpdate> =>
  runUpdate({ cwd: dir, inputs: [], env: env(), ...over });
const entry = (): Citation => {
  const [found] = readPage(PAGE, text(PAGE)).citations;
  if (found === undefined) throw new Error("no entry");
  return found.citation;
};
const sourceOf = (run: CheckRun): SourceEnd => {
  const end = run.pages.flatMap((p) => p.citations)[0]?.source;
  if (end === undefined) throw new Error("no citation");
  return end;
};
const findings = (run: CheckRun): CitationFinding[] => run.pages.flatMap((p) => p.findings);
const refusal = async (run: Promise<unknown>): Promise<string> =>
  run.then(
    () => "no refusal",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );

describe("a Confluence page as a source", () => {
  it.each([
    ["its name", (): string => "confluence:12345:2"],
    ["its address", (): string => `${site.url}/spaces/ENG/pages/12345/Plans:2`],
  ])("is written by %s as repo and file, with no commit", async (_, src) => {
    await add(src());
    expect(entry().source).toEqual({ repo: "confluence", file: "12345", lines: 2, integrity: hashLines(FACT) });
    expect(sourceOf(await check())).toMatchObject({ src: "confluence:12345:2", status: "current" });
  });

  it("can be cited whole, where the id reads like a line number", async () => {
    await add("confluence:12345");
    expect(entry().source).toMatchObject({ repo: "confluence", file: "12345" });
    expect(entry().source.lines).toBeUndefined();
    expect(sourceOf(await check()).status).toBe("current");
  });

  it("names the version a changed source last held at, on the claim's own line", async () => {
    await add("confluence:12345:2");
    site.pages["12345"]?.versions.push(body(90), `${body(90)}<p>More.</p>`);
    const run = await check();
    expect(sourceOf(run)).toMatchObject({ status: "changed", baselineVersion: "3" });
    expect(sourceOf(run).baselineSha).toBeUndefined();
    expect(run.summary.failed).toBe(1);
    expect(findings(run)[0]?.message).toBe(
      "changed since version 3, 2 versions. Check the sentence against the source, then run manni cite update --accept --only limit.",
    );
    expect(renderCheckGithub(run)).toMatch(/^::error file=docs\/limits\.md,line=\d+,/);
    expect(renderCheckPretty(run, { color: false, showDiff: true })).toContain("+Free accounts get 90 requests a minute.");
    expect(JSON.parse(renderCheckJson(run))).toMatchObject({ pages: [{ citations: [{ source: { repo: "confluence", baselineVersion: "3" } }] }] });

    await update({ accept: true });
    expect(entry().source).toEqual({ repo: "confluence", file: "12345", lines: 2, integrity: hashLines(FACT.replace("60", "90")) });
    expect(sourceOf(await check()).status).toBe("current");
  });

  it("reads a page's versions once, however many entries cite it, and past one it cannot read", async () => {
    await add("confluence:12345:2");
    await add("confluence:12345:3", { id: "team", pageLines: undefined });
    site.pages["12345"]?.versions.push("<p>broken", body(90).replace("600", "900"));
    site.requests.length = 0;
    const run = await check();
    expect(run.pages.flatMap((p) => p.citations.map((c) => [c.source.status, c.source.baselineVersion]))).toEqual([
      ["changed", "3"],
      ["changed", "3"],
    ]);
    // The page as it is, then one list that carries every version's text.
    expect(site.requests.map((r) => r.replace(/^.*\/pages\//, "").split(" ")[0])).toEqual([
      "12345?body-format=storage",
      "12345/versions?body-format=storage&limit=25",
    ]);
  });

  it("follows a line that moved on the page", async () => {
    await add("confluence:12345:2");
    site.pages["12345"]?.versions.push(`<p>New first line.</p>${body(60)}`);
    expect(sourceOf(await check())).toMatchObject({ status: "moved", newSrc: "confluence:12345:3" });
    await update();
    expect(entry().source.lines).toBe(3);
  });

  it("says which page never held the pin, and how far back it looked", async () => {
    await add("confluence:12345:2");
    put(PAGE, text(PAGE).replace(hashLines(FACT), hashLines("Nothing said this.")));
    expect(findings(await check())[0]?.message).toContain("never true: the pin held at no version of confluence:12345.");
    site.pages["12345"]?.versions.push(...Array.from({ length: 30 }, () => body(60)));
    const [finding] = findings(await check());
    expect(finding?.message).toContain("changed, more than 25 versions ago.");
    expect(finding?.message).not.toContain("fetch-depth");
  });

  it("is missing when the page is not there, and the advice names the token first", async () => {
    await add("confluence:12345:2");
    site.pages = {};
    const run = await check();
    expect(findings(run)[0]).toMatchObject({
      rule: "source-missing",
      message: "missing (confluence:12345 is not there, or CONFLUENCE_TOKEN cannot see it). Check the page and the token before removing the entry.",
    });
    expect(await refusal(add("confluence:12345:2", { id: "again", pageLines: undefined }))).toBe("confluence:12345 is not there, or CONFLUENCE_TOKEN cannot see it.");
  });

  it("is skipped offline, with no request and no token, and the claim is still checked", async () => {
    await add("confluence:12345:2");
    site.requests.length = 0;
    put(PAGE, text(PAGE).replace(CLAIM, "The limit is ninety requests a minute."));
    const run = await check({ offline: true, env: {} });
    expect(sourceOf(run).status).toBe("skipped");
    expect(findings(run).map((f) => f.rule)).toEqual(["claim-changed"]);
    expect(site.requests).toEqual([]);
  });

  it("is not judged by its quote where it was skipped", async () => {
    put(PAGE, text(PAGE).replace(CLAIM, `\`\`\`text\n${FACT}\n\`\`\``));
    await add("confluence:12345:2", { pageLines: { start: 7, end: 9 }, quote: true });
    // The block was copied again from the changed page, and not re-pinned.
    site.pages["12345"]?.versions.push(body(90));
    put(PAGE, text(PAGE).replace(FACT, FACT.replace("60", "90")));
    expect(findings(await check()).map((f) => f.rule)).not.toContain("quote-drift");
    expect(findings(await check({ offline: true })).map((f) => f.rule)).not.toContain("quote-drift");
  });

  it.skipIf(!gitAvailable())("is left out of cite history as a page, not as a repo", async () => {
    await add("confluence:12345:2");
    commitAll(dir, "cite it");
    const notices: string[] = [];
    await runHistory({ cwd: dir, inputs: [], env: env(), onNotice: (m) => notices.push(m) });
    expect(notices).toEqual(["cite history walks git, so 1 citation of a page in another system is left out: limit."]);
  });

  it.skipIf(!gitAvailable())("has no name in the diff of an encrypted source, in a system or in git", async () => {
    const keyed = env({ MANNI_ENCRYPTION_KEY: KEY });
    const shown = async (): Promise<string> => {
      const run = await check({ env: keyed, showDiff: true });
      return renderCheckPretty(run, { color: false, showDiff: true }) + renderCheckJson(run);
    };
    await add("confluence:12345:2", { env: keyed });
    site.pages["12345"]?.versions.push(body(90));
    const page = await shown();
    expect(page).toContain("+Free accounts get 90 requests a minute.");
    expect(page).not.toContain("12345");

    put(PAGE, `---\ntitle: Limits\n---\n\n# Limits\n\n${CLAIM}\n`);
    put("lib/secret-limits.txt", `${FACT}\n`);
    commitAll(dir, "add secret-limits.txt");
    await add("lib/secret-limits.txt:1", { env: keyed });
    put("lib/secret-limits.txt", `${FACT.replace("60", "90")}\n`);
    commitAll(dir, "raise secret-limits.txt");
    const file = await shown();
    expect(file).toContain("+Free accounts get 90 requests a minute.");
    expect(file).toContain("1 commit");
    expect(file).not.toContain("secret-limits");
    // Git prints no hunk for a file it holds to be binary, only its name.
    put(".gitattributes", "lib/*.txt -diff\n");
    const binary = await shown();
    expect(binary).toContain("changed since");
    expect(binary).not.toContain("secret-limits");
  });

  it("is encrypted under a key, never named, and rotates", async () => {
    const keyed = env({ MANNI_ENCRYPTION_KEY: KEY });
    await add("confluence:12345:2", { env: keyed });
    const { repo, file, integrity } = entry().source;
    expect(repo).toBe("confluence");
    expect(decryptSourcePath(file, KEY)).toBe("12345");
    expect(integrity).toBe(hashLines(FACT, KEY));
    expect(sourceOf(await check({ env: keyed })).status).toBe("current");

    // Nothing a run says names the page: not a finding, not an outage.
    const { pages } = site;
    site.pages = {};
    const gone = await check({ env: keyed });
    expect(findings(gone)[0]?.message).toContain("missing (the page is not there, or CONFLUENCE_TOKEN cannot see it)");
    expect(renderCheckGithub(gone) + renderCheckJson(gone)).not.toContain("12345");
    site.pages = pages;
    site.failures = [{ status: 503 }, { status: 503 }];
    const outage = await refusal(check({ env: keyed }));
    expect(outage).toMatch(/^confluence:~.{4}…:2 could not be read\. The reader's message is left out, because it names the source\.$/);

    await runKeyRotate({ cwd: dir, inputs: [], to: NEXT, env: keyed });
    expect(decryptSourcePath(entry().source.file, NEXT)).toBe("12345");
    expect(sourceOf(await check({ env: env({ MANNI_ENCRYPTION_KEY: NEXT }) })).status).toBe("current");
  });

  it("is left alone by a source spelled like a line of a file", async () => {
    put("notion2", "one\ntwo\n");
    if (gitAvailable()) commitAll(dir, "a file");
    await add("notion2:2");
    expect(entry().source).toMatchObject({ file: "notion2", lines: 2 });
    expect(entry().source.repo).toBeUndefined();
  });
});

describe("a page a command reads, as a source", () => {
  it("is pinned, checked without history, and accepted", async () => {
    await add("notion:1f0c9d2e:2");
    expect(entry().source).toEqual({ repo: "notion", file: "1f0c9d2e", lines: 2, integrity: hashLines(FACT) });
    put("pages/1f0c9d2e.txt", "Plans\nFree accounts get 90 requests a minute.\n");
    const notices: string[] = [];
    const run = await check({ showDiff: true, onNotice: (m) => notices.push(m) });
    expect(findings(run)[0]?.message).toMatch(/^changed\. /);
    expect(notices).toEqual([
      "notion keeps no earlier versions manni can read, so its pages are checked without history: no reanchored claims, no diffs.",
    ]);
    await update({ accept: true });
    expect(sourceOf(await check()).status).toBe("current");
  });

  it("stops the run when its command fails", async () => {
    await add("notion:1f0c9d2e:2");
    put("manni.config.yaml", text("manni.config.yaml").replace(/( {2}notion:\n {4}command: ).*/, '$1[node, -e, "process.exit(4)", "{input}"]'));
    expect(await refusal(check())).toBe("notion:1f0c9d2e: node -e process.exit(4) exited 4.");
  });
});

describe("an .odt file as a source", () => {
  it("pins its text, not its bytes, and reads it offline", async () => {
    await add("specs/plans.odt:2");
    expect(entry().source).toMatchObject({ file: "specs/plans.odt", lines: 2, integrity: hashLines(FACT) });
    expect(sourceOf(await check({ offline: true })).status).toBe("current");
    put("specs/plans.odt", odt(["New first line.", "Plans", FACT]));
    expect(sourceOf(await check())).toMatchObject({ status: "moved", newSrc: "specs/plans.odt:3" });
  });

  it("reads changed, never never-true, since no older copy can be read", async () => {
    await add("specs/plans.odt:2");
    if (gitAvailable()) commitAll(dir, "cite it");
    put("specs/plans.odt", odt(["Plans", "Free accounts get 90 requests a minute."]));
    if (gitAvailable()) commitAll(dir, "raise it");
    const notices: string[] = [];
    expect(sourceOf(await check({ onNotice: (m) => notices.push(m) })).status).toBe("changed");
    expect(notices.join("\n")).toContain("odt keeps no earlier versions manni can read");
    await update({ accept: true });
    expect(sourceOf(await check()).status).toBe("current");
  });

  it.skipIf(!gitAvailable())("reads the same in a shallow clone, which has nothing more to fetch", async () => {
    await add("specs/plans.odt:2");
    commitAll(dir, "cite it");
    put("specs/plans.odt", odt(["Plans", "Free accounts get 90 requests a minute."]));
    commitAll(dir, "raise it");
    const clone = mkdtempSync(join(tmpdir(), "manni-shallow-"));
    try {
      execFileSync("git", ["clone", "--quiet", "--depth", "1", pathToFileURL(dir).href, clone]);
      const run = await check({ cwd: clone });
      expect(sourceOf(run).status).toBe("changed");
      expect(sourceOf(run).historyAvailable).not.toBe(false);
      expect(renderCheckPretty(run, { color: false }) + findings(run).map((f) => f.message).join()).not.toMatch(/fetch-depth|history unavailable/);
    } finally {
      removeTempRepo(clone);
    }
  });

  it.skipIf(!gitAvailable())("is left out of cite history by name", async () => {
    await add("specs/plans.odt:2");
    commitAll(dir, "cite it");
    const notices: string[] = [];
    const run = await runHistory({ cwd: dir, inputs: [], env: env(), onNotice: (m) => notices.push(m) });
    expect(notices).toContain("cite history cannot read a reader's files at older commits, so 1 citation of a file a reader takes is left out: limit.");
    expect(JSON.stringify(run)).not.toContain("never-true");
  });

  it("does not name an encrypted file its command failed on", async () => {
    const keyed = env({ MANNI_ENCRYPTION_KEY: KEY });
    await add("specs/plans.odt:2", { env: keyed });
    put("specs/plans.odt", "not a document");
    const said = await refusal(check({ env: keyed }));
    expect(said).toContain("The reader's message is left out, because it names the source.");
    expect(said).not.toContain("plans");
  });
});
