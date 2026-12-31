/**
 * Claims on pages another system holds (proposal 0138), through every command
 * that reads one, against a stand-in Confluence. No test touches the network.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parse as parseYaml } from "yaml";
import { runAdd } from "../../src/cite/commands/add.js";
import { runCheck } from "../../src/cite/commands/check.js";
import { runHistory } from "../../src/cite/commands/history.js";
import { runRemove } from "../../src/cite/commands/remove.js";
import { runShow } from "../../src/cite/commands/show.js";
import { runUpdate } from "../../src/cite/commands/update.js";
import { renderCheckGithub } from "../../src/cite/reporters/github.js";
import { renderCheckJson, renderShowJson } from "../../src/cite/reporters/json.js";
import { renderCheckPretty, renderShowPretty } from "../../src/cite/reporters/pretty.js";
import { renderCheckSarif } from "../../src/cite/reporters/sarif.js";
import type { AddOptions, AddResult, CheckOptions, CheckRun, Citation, UpdateOptions } from "../../src/cite/types.js";
import { runFamilyCheck } from "../../src/family/commands/check.js";
import { runStatus } from "../../src/family/commands/status.js";
import { runKeyRotate } from "../../src/key/index.js";
import { runValidate } from "../../src/meta/commands/validate.js";
import { TOKEN, fakeConfluence, type FakeSite } from "../helpers/confluence.js";

/** Fixed test keys. Never real ones. */
const KEY = "system-pages-key-0123456789abcdef0123";
const NEXT = "system-pages-next-0123456789abcdef012";
const PAGE = "confluence:12345";
const CLAIM = "Requests time out after 30 seconds.";
const body = (seconds: number): string =>
  `<h2>Timeouts</h2><p>Requests time out after ${String(seconds)} seconds.</p><p>A failed request is retried 3 times.</p>`;
const sha = (text: string): string => `sha256-${createHash("sha256").update(text).digest("hex")}`;

let site: FakeSite;
let dir: string;
const env = (extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => ({ CONFLUENCE_TOKEN: TOKEN, ...extra });

beforeEach(async () => {
  site = await fakeConfluence({
    "12345": { title: "Service limits", versions: [body(10), body(20), body(30)] },
    "999": { title: "Uncited", versions: ["<p>Nobody cites this.</p>"] },
  });
  dir = mkdtempSync(join(tmpdir(), "manni-systems-"));
  mkdirSync(join(dir, "lib"));
  mkdirSync(join(dir, "docs"));
  write("lib/limits.ts", "// limits\nexport const TIMEOUT = 30;\nexport const RETRIES = 3;\n");
  write("docs/guide.md", "---\ntitle: Guide\n---\n\n# Guide\n");
  write("runbooks.citations.yaml", "{}\n");
  config();
  git("init", "-q");
  commit("start");
});
afterEach(async () => {
  await site.close();
  rmSync(dir, { recursive: true, force: true });
});

function write(path: string, text: string): void {
  writeFileSync(join(dir, path), text);
}
const read = (path: string): string => readFileSync(join(dir, path), "utf8");
function config(extra = "", collections = `  - name: site\n    paths: ["docs/**/*.md"]\n`): void {
  write(
    "manni.config.yaml",
    `tools:\n  confluence:\n    url: ${site.url}\n    tokenEnv: CONFLUENCE_TOKEN\n${extra}collections:\n${collections}  - name: runbooks\n    paths: ["confluence:**"]\n    externalMetadata:\n      - file: runbooks.citations.yaml\n        keys: [citations]\n`,
  );
}
function git(...args: string[]): void {
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.invalid", ...args], { cwd: dir, stdio: "pipe" });
}
function commit(message: string): void {
  git("add", "-A");
  git("commit", "-qm", message);
}
const add = (over: Partial<AddOptions> = {}): Promise<AddResult> =>
  runAdd({ cwd: dir, page: PAGE, pageLines: { start: 2, end: 2 }, src: "lib/limits.ts:2", id: "timeout", env: env(), ...over });
const check = (over: Partial<CheckOptions> = {}): Promise<CheckRun> => runCheck({ cwd: dir, inputs: [], env: env(), ...over });
const update = (over: Partial<UpdateOptions> = {}): ReturnType<typeof runUpdate> =>
  runUpdate({ cwd: dir, inputs: [PAGE], env: env(), ...over });
const entries = (): Citation[] =>
  (parseYaml(read("runbooks.citations.yaml")) as Record<string, { citations: Citation[] }> | null)?.[PAGE]?.citations ?? [];
/** Pin what an older version of the page said, as an edit since the pin leaves it. */
const pinnedAt = (seconds: number): void => {
  write("runbooks.citations.yaml", read("runbooks.citations.yaml").replace(sha(CLAIM), sha(CLAIM.replace("30", String(seconds)))));
};
const pageOf = (run: CheckRun): CheckRun["pages"][number] => {
  const page = run.pages.find((p) => p.file === PAGE);
  if (page === undefined) throw new Error("the page was not checked");
  return page;
};
const ends = (run: CheckRun): string[] => pageOf(run).citations.map((c) => `${String(c.claim?.status)}/${c.source.status}`);
const refusal = async (run: Promise<unknown>): Promise<string> =>
  run.then(
    () => "no refusal",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );

describe("show", () => {
  it.each([
    ["its name, as the CLI splits it", { page: "confluence", lines: { start: 12345, end: 12345 } }],
    ["its name", { page: PAGE }],
    ["its address", { page: "ADDRESS" }],
  ])("prints a page by %s", async (_, asked) => {
    const page = asked.page === "ADDRESS" ? `${site.url}/spaces/ENG/pages/12345/Service+limits` : asked.page;
    const result = await runShow({ cwd: dir, env: env(), ...asked, page });
    expect(renderShowPretty(result).split("\n").slice(0, 3)).toEqual([
      "confluence:12345  Service limits  version 3",
      "     1  Timeouts",
      `     2  ${CLAIM}`,
    ]);
    expect(JSON.parse(renderShowJson(result))).toMatchObject({ page: PAGE, title: "Service limits", version: "3", firstLine: 1 });
  });

  it("refuses lines past the end, and a page that is not there", async () => {
    expect(await refusal(runShow({ cwd: dir, env: env(), page: PAGE, lines: { start: 9, end: 9 } }))).toContain("confluence:12345");
    expect(await refusal(runShow({ cwd: dir, env: env(), page: "confluence:404" }))).toBe(
      "confluence:404 is not there, or CONFLUENCE_TOKEN cannot see it.",
    );
  });

  it("needs no valid key, since it decrypts nothing", async () => {
    expect((await runShow({ cwd: dir, env: env({ MANNI_ENCRYPTION_KEY: "short" }), page: "docs/guide.md" })).lines[1]).toBe("title: Guide");
  });

  it("names a system nobody configured", async () => {
    write("manni.config.yaml", "collections:\n  - name: site\n    paths: [docs]\n");
    const asked = { cwd: dir, env: env(), page: "confluence", lines: { start: 12345, end: 12345 } };
    expect(await refusal(runShow(asked))).toBe(
      "No system named confluence is configured. Set tools.confluence in manni.config.yaml.",
    );
  });

  it("reads a real file named after a system's lines as that file when no system has the name", async () => {
    write("manni.config.yaml", "collections:\n  - name: site\n    paths: [docs]\n");
    write("notes", "one\ntwo\n");
    expect((await runShow({ cwd: dir, env: env(), page: "notes", lines: { start: 2, end: 2 } })).lines).toEqual(["two"]);
  });
});

describe("add", () => {
  it("writes the entry to the manifest, from any directory", async () => {
    const result = await add({ cwd: join(dir, "docs"), configPath: "../manni.config.yaml" });
    expect(result.file).toBe(PAGE);
    expect(entries()).toMatchObject([{ id: "timeout", claim: { lines: 2, integrity: sha(CLAIM) }, source: { file: "lib/limits.ts", lines: 2 } }]);
    expect(ends(await check())).toEqual(["current/current"]);
    expect(ends(await check({ cwd: join(dir, "docs"), inputs: [PAGE], configPath: "../manni.config.yaml" }))).toEqual(["current/current"]);
  });

  it("refuses a marker, and a page no collection covers", async () => {
    expect(await refusal(add({ marker: true }))).toBe(
      "--marker writes into the page, and manni only reads confluence:12345. Drop --marker.",
    );
    config("", `  - name: other\n    paths: ["docs/**"]\n`);
    write("manni.config.yaml", read("manni.config.yaml").replace('"confluence:**"', '"confluence:777"'));
    expect(await refusal(add())).toBe(
      "confluence:12345 has nowhere to keep citations. Add a collection whose paths cover it and whose externalMetadata owns citations.",
    );
  });

  it("encrypts a claim's hash only when asked, whatever key there is", async () => {
    await add({ env: env({ MANNI_ENCRYPTION_KEY: KEY }), encrypt: false });
    await add({ env: env({ MANNI_ENCRYPTION_KEY: KEY }), encrypt: false, encryptClaim: true, id: "retries", pageLines: { start: 3, end: 3 }, src: "lib/limits.ts:3" });
    expect(entries().map((e) => e.claim?.integrity.split("-")[0])).toEqual(["sha256", "hmac"]);
  });
});

describe("check", () => {
  beforeEach(async () => {
    await add();
    commit("pin");
    site.requests.length = 0;
  });

  it("reads the pages the manifest names, and no others", async () => {
    const run = await check();
    expect(run.pages.map((p) => p.file)).toEqual(["docs/guide.md", PAGE]);
    expect(site.requests.map((r) => r.split("?")[0])).toEqual(["/wiki/api/v2/pages/12345"]);
    expect(pageOf(run)).toMatchObject({ title: "Service limits", version: "3", url: `${site.url}/spaces/ENG/pages/12345/Page` });
  });

  it("takes the page's name, its address and --exclude", async () => {
    expect((await check({ inputs: [PAGE] })).pages.map((p) => p.file)).toEqual([PAGE]);
    expect((await check({ inputs: [`${site.url}/spaces/ENG/pages/12345/X`] })).pages.map((p) => p.file)).toEqual([PAGE]);
    expect((await check({ exclude: [PAGE] })).pages.map((p) => p.file)).toEqual(["docs/guide.md"]);
    expect((await check({ collection: ["runbooks"] })).pages.map((p) => p.file)).toEqual([PAGE]);
  });

  it("names the version a changed claim last held at, on the manifest entry", async () => {
    pinnedAt(10);
    const run = await check();
    const page = pageOf(run);
    expect(page.citations[0]?.claim).toMatchObject({ status: "changed", baselineVersion: "1" });
    expect(page.citations[0]?.claim?.commitSha).toBeUndefined();
    expect(page.findings).toMatchObject([
      { rule: "claim-changed", file: "runbooks.citations.yaml", line: 3, message: expect.stringContaining("changed since version 1, 2 versions.") as string },
    ]);
    const pretty = renderCheckPretty(run, { color: false, showDiff: true });
    expect(pretty).toContain(`${PAGE}@1:2`);
    expect(pretty).toContain(`${site.url}/spaces/ENG/pages/12345/Page`);
    expect(JSON.parse(renderCheckJson(run))).toMatchObject({ pages: [{}, { citations: [{ claim: { baselineVersion: "1" } }] }] });
  });

  it("says how far back it looked, in versions, for a claim older than that", async () => {
    pinnedAt(10);
    site.pages["12345"]?.versions.push(...Array.from({ length: 30 }, () => body(30)));
    const run = await check();
    const message = pageOf(run).findings[0]?.message;
    expect(message).toContain("has changed since it was pinned, more than 25 versions ago.");
    expect(message).not.toContain("fetch-depth");
    expect(renderCheckPretty(run, { color: false })).toContain("changed, more than 25 versions ago");
  });

  it("finds a claim the page moved", async () => {
    site.pages["12345"]?.versions.push(`<p>New first line.</p>${body(30)}`);
    const run = await check();
    expect(pageOf(run).citations[0]?.claim).toMatchObject({ status: "moved", newLines: "3" });
  });

  it("annotates a changed source on the source, and names the page", async () => {
    write("lib/limits.ts", read("lib/limits.ts").replace("30", "60"));
    commit("raise");
    const run = await check();
    expect(run.summary.failed).toBe(1);
    const github = renderCheckGithub(run);
    expect(github).toMatch(/^::error file=lib\/limits\.ts,line=2,title=manni%3Acite\/source-changed::/);
    expect(github).toContain("%0AClaimed by confluence:12345 (Service limits)");
    const sarif = renderCheckSarif(run);
    expect(sarif).toContain('"uri": "lib/limits.ts"');
    expect(sarif).toContain("Claimed by confluence:12345");
  });

  it("never names an encrypted source, and annotates its entry instead", async () => {
    write("runbooks.citations.yaml", "{}\n");
    const keyed = env({ MANNI_ENCRYPTION_KEY: KEY });
    await add({ env: keyed });
    write("lib/limits.ts", read("lib/limits.ts").replace("30", "60"));
    commit("raise");
    const run = await check({ env: keyed });
    for (const text of [renderCheckGithub(run), renderCheckSarif(run)]) {
      expect(text).toContain("runbooks.citations.yaml");
      expect(text).not.toContain("limits.ts");
    }
  });

  it("asks nothing and needs no token with --offline, and still fails on the source", async () => {
    pinnedAt(10);
    write("lib/limits.ts", read("lib/limits.ts").replace("30", "60"));
    commit("raise");
    const run = await check({ offline: true, env: {} });
    expect(ends(run)).toEqual(["skipped/changed"]);
    expect(run.summary.failed).toBe(1);
    expect(site.requests).toEqual([]);
  });

  it("reports a page that is not there as a warning that names the token", async () => {
    site.pages = {};
    const run = await check();
    expect(ends(run)).toEqual(["missing/current"]);
    expect(run.summary).toMatchObject({ failed: 0, warnings: 1 });
    expect(pageOf(run).findings[0]).toMatchObject({
      rule: "claim-missing",
      message: "timeout: confluence:12345 is not there, or CONFLUENCE_TOKEN cannot see it. Check the page and the token before removing the entry.",
    });
  });

  it.each([
    ["an expired token", (): void => void (site.accepts = "another"), "confluence: the site refused CONFLUENCE_TOKEN (HTTP 404)."],
    ["a 401", (): void => void (site.failures = [{ status: 401 }]), "confluence: the site refused CONFLUENCE_TOKEN (HTTP 401)."],
    ["an outage", (): void => void (site.failures = [{ status: 503 }, { status: 503 }]), "confluence:12345 could not be read: HTTP 503."],
  ])("stops the run on %s, with no finding", async (_, arrange, message) => {
    arrange();
    expect(await refusal(check())).toBe(message);
  });

  it("names an empty token variable, and offers --offline", async () => {
    expect(await refusal(check({ env: {} }))).toBe(
      'confluence: the environment variable CONFLUENCE_TOKEN named by "tokenEnv" is not set. Set it, or pass --offline to skip what needs it.',
    );
  });

  it("does not walk a page it cannot walk in history, and says so", async () => {
    const notices: string[] = [];
    await runHistory({ cwd: dir, inputs: [], env: env(), onNotice: (m) => notices.push(m) });
    expect(notices).toContain("cite history walks git, so 1 page is left out: confluence:12345.");
    expect(site.requests).toEqual([]);
  });
});

describe("update and remove", () => {
  beforeEach(async () => {
    await add();
    commit("pin");
    site.requests.length = 0;
  });

  it("repairs a moved claim", async () => {
    site.pages["12345"]?.versions.push(`<p>New first line.</p>${body(30)}`);
    await update();
    expect(entries()[0]?.claim?.lines).toBe(3);
    expect(ends(await check())).toEqual(["current/current"]);
  });

  it("re-pins a changed claim when it is named, and a blanket accept leaves one it cannot vouch for", async () => {
    pinnedAt(10);
    await update({ accept: true });
    expect(entries()[0]?.claim?.integrity).toBe(sha(CLAIM.replace("30", "10")));
    await update({ accept: true, only: ["timeout"] });
    expect(entries()[0]?.claim?.integrity).toBe(sha(CLAIM));
  });

  it("repairs the source offline and leaves the claim alone", async () => {
    write("lib/limits.ts", `// a new line\n${read("lib/limits.ts")}`);
    commit("shift");
    await update({ offline: true, env: {} });
    expect(entries()[0]).toMatchObject({ claim: { lines: 2, integrity: sha(CLAIM) }, source: { lines: 3 } });
    expect(site.requests).toEqual([]);
  });

  it("removes an entry where the sources are not checked out", async () => {
    config("", undefined);
    write("manni.config.yaml", `cite:\n  root: ../nowhere\n${read("manni.config.yaml")}`);
    expect((await runRemove({ cwd: dir, inputs: [PAGE], only: ["timeout"], env: {} })).removed).toBe(1);
  });

  it("removes an entry without asking for the page", async () => {
    const run = await runRemove({ cwd: dir, inputs: [PAGE], only: ["timeout"], env: {} });
    expect(run.removed).toBe(1);
    expect(entries()).toEqual([]);
    expect(site.requests).toEqual([]);
  });
});

describe("key rotate", () => {
  const rotate = (over: NodeJS.ProcessEnv = {}): ReturnType<typeof runKeyRotate> =>
    runKeyRotate({ cwd: dir, inputs: [], to: NEXT, env: env({ MANNI_ENCRYPTION_KEY: KEY, ...over }) });

  it("reads the page and re-keys its encrypted claim", async () => {
    await add({ env: env({ MANNI_ENCRYPTION_KEY: KEY }), encrypt: false, encryptClaim: true });
    const run = await rotate();
    expect(run.exitCode).toBe(0);
    expect(run.pages).toMatchObject([{ file: PAGE, rewritten: [{ end: "claim" }] }]);
    expect(ends(await check({ env: env({ MANNI_ENCRYPTION_KEY: NEXT }) }))).toEqual(["current/current"]);
  });

  it("writes nothing when it has no token to read the page with", async () => {
    await add({ env: env({ MANNI_ENCRYPTION_KEY: KEY }), encrypt: false, encryptClaim: true });
    const before = read("runbooks.citations.yaml");
    expect(await refusal(rotate({ CONFLUENCE_TOKEN: "" }))).toBe(
      'confluence: the environment variable CONFLUENCE_TOKEN named by "tokenEnv" is not set. Rotation reads every page with an encrypted claim. Nothing was written.',
    );
    expect(read("runbooks.citations.yaml")).toBe(before);
  });

  it("asks for no page when no claim is encrypted", async () => {
    await add({ env: env({ MANNI_ENCRYPTION_KEY: KEY }) });
    site.requests.length = 0;
    expect((await rotate({ CONFLUENCE_TOKEN: "" })).exitCode).toBe(0);
    expect(site.requests).toEqual([]);
  });
});

describe("a run whose systems hold no cited page", () => {
  const NOTHING = 'No files matched. Patterns tried: "confluence:**".';
  it("is refused, as a glob that matches nothing is, unless it is allowed", async () => {
    for (const run of [
      (allowEmpty?: boolean) => check({ inputs: ["confluence:**"], allowEmpty }),
      (allowEmpty?: boolean) => check({ collection: ["runbooks"], allowEmpty }),
      (allowEmpty?: boolean) => update({ inputs: ["confluence:**"], allowEmpty }),
      (allowEmpty?: boolean) =>
        runKeyRotate({ cwd: dir, inputs: ["confluence:**"], to: NEXT, allowEmpty, env: env({ MANNI_ENCRYPTION_KEY: KEY }) }),
    ]) {
      expect(await refusal(run())).toContain(NOTHING);
      expect(await refusal(run(true))).toBe("no refusal");
    }
    await add();
    expect(await refusal(check({ inputs: ["confluence:**"], exclude: ["confluence:**"] }))).toContain("No files matched.");
  });

  it("is not a page named by its id, which key rotate then has nothing to do for", async () => {
    const run = await runKeyRotate({ cwd: dir, inputs: [PAGE], to: NEXT, env: env({ MANNI_ENCRYPTION_KEY: KEY }) });
    expect(run.exitCode).toBe(0);
    expect(site.requests).toEqual([]);
  });

  it("is no matter beside files that are there", async () => {
    expect((await check()).pages.map((p) => p.file)).toEqual(["docs/guide.md"]);
  });
});

describe("the other tools", () => {
  it("leave the page to cite, and still report an entry that names nothing", async () => {
    await add();
    site.requests.length = 0;
    expect((await runValidate({ cwd: dir, inputs: [] })).summary.files).toBe(1);
    write("runbooks.citations.yaml", `${read("runbooks.citations.yaml")}docs/gone.md:\n  citations: []\n`);
    expect(await refusal(runValidate({ cwd: dir, inputs: [] }))).toContain('names "docs/gone.md", which this run did not load');
  });

  it("manni check and manni status find cite not set up while no page is cited", async () => {
    config("", "");
    // What the agent hooks run: cite is skipped, not in error.
    const changed = await runFamilyCheck({ cwd: dir, scope: { kind: "changed" } });
    expect(changed.checks.find((c) => c.command === "cite check")).toMatchObject({ status: "skipped", message: "no page carries citations" });
    expect(changed.status).toBe("pass");
    // A bare run says that nothing is set up, rather than that cite could not run.
    expect(await refusal(runFamilyCheck({ cwd: dir, scope: { kind: "all" } }))).toContain("Nothing is set up to check in manni.config.yaml.");
    expect((await runStatus({ cwd: dir })).domains.find((d) => d.name === "cite")?.status).toBe("not-set-up");
    expect(site.requests).toEqual([]);
  });

  it.each([
    ["is refused", "", { status: "error" }, "unknown"],
    ["is allowed where cite.allowEmpty says so", "cite:\n  allowEmpty: true\n", { status: "skipped", message: "no page carries citations" }, "not-set-up"],
  ])("a file glob that matches nothing %s, in manni check and manni status", async (_, cite, outcome, status) => {
    config("", undefined);
    write("manni.config.yaml", `${cite}${read("manni.config.yaml").replace("docs/**/*.md", "nowhere/**/*.md")}`);
    const run = await runFamilyCheck({ cwd: dir, scope: { kind: "changed" } });
    expect(run.checks.find((c) => c.command === "cite check")).toMatchObject(outcome);
    expect((await runStatus({ cwd: dir })).domains.find((d) => d.name === "cite")?.status).toBe(status);
  });

  it("manni check reads it offline, beside files or alone", async () => {
    await add();
    commit("pin");
    site.requests.length = 0;
    for (const collections of [undefined, ""]) {
      if (collections !== undefined) config("", collections);
      const run = await runFamilyCheck({ cwd: dir, scope: { kind: "all" } });
      expect(run.checks.filter((c) => c.status === "error")).toEqual([]);
      expect(run.checks.find((c) => c.command === "cite check")?.status).toBe("pass");
      const cite = (await runStatus({ cwd: dir })).domains.find((d) => d.name === "cite");
      expect(cite).toMatchObject({ status: "in-play", reason: "1 page carries citations" });
    }
    expect(site.requests).toEqual([]);
  });
});

describe("the config", () => {
  const set = (from: string, to: string): void => {
    write("manni.config.yaml", read("manni.config.yaml").replace(from, to));
  };
  it.each([
    ["a missing url", (): void => { set(`    url: ${site.url}\n`, ""); }, "manni.config.yaml: tools.confluence.url is required."],
    ["a plain http url", (): void => { set(site.url, "http://acme.example/wiki"); }, "manni.config.yaml: tools.confluence.url must be an https URL."],
    ["a credential in the url", (): void => { set(site.url, "https://me:secret@acme.atlassian.net/wiki"); }, "manni.config.yaml: tools.confluence.url must be an https URL."],
    ["a site that is no mapping", (): void => { set(`\n    url: ${site.url}\n    tokenEnv: CONFLUENCE_TOKEN`, " yes"); }, "manni.config.yaml: tools.confluence must be a mapping."],
    ["an unknown key", (): void => { set("tokenEnv:", "token:"); }, 'manni.config.yaml: tools.confluence has unknown key "token". Supported keys: url, tokenEnv.'],
    ["a blank tokenEnv", (): void => { set("tokenEnv: CONFLUENCE_TOKEN", 'tokenEnv: " "'); }, "manni.config.yaml: tools.confluence.tokenEnv must be the name of an environment variable."],
    ["an unknown system", (): void => { set('"confluence:**"', '"notion:**"'); }, "manni.config.yaml: collections[1].paths names notion, which tools: does not configure."],
    ["a {page} manifest", (): void => { set("file: runbooks.citations.yaml", 'file: "{page}.citations.yaml"'); }, "manni.config.yaml: collections[1].externalMetadata[0].file uses {page}, and confluence pages have no path. Name one file."],
    ["a repo with the system's name", (): void => { set("collections:", "cite:\n  repos: { confluence: ../x }\ncollections:"); }, "manni.config.yaml: cite.repos.confluence is also a system under tools. Rename the repo."],
  ])("refuses %s", async (_, arrange, message) => {
    arrange();
    const said = await refusal(check());
    expect(said).toBe(message);
    expect(said).not.toContain("secret");
  });
});
