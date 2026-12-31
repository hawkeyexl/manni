/**
 * Notion pages, read by manni itself (proposal 0139): their text, their
 * addresses, what Notion's refusals mean, and each verb over one as a claim
 * and as a source. `fetch` is a stand-in, so no test uses the network.
 */
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { runAdd } from "../../src/cite/commands/add.js";
import { runCheck } from "../../src/cite/commands/check.js";
import { runRemove } from "../../src/cite/commands/remove.js";
import { runShow } from "../../src/cite/commands/show.js";
import { runUpdate } from "../../src/cite/commands/update.js";
import { hashLines } from "../../src/cite/core/hash.js";
import { notionReader } from "../../src/cite/readers/notion.js";
import { renderCheckGithub } from "../../src/cite/reporters/github.js";
import { renderCheckJson } from "../../src/cite/reporters/json.js";
import { renderCheckPretty, renderShowPretty } from "../../src/cite/reporters/pretty.js";
import type { AddOptions, AddResult, CheckOptions, CheckRun } from "../../src/cite/types.js";
import { runKeyRotate } from "../../src/key/index.js";
import { NOTION_TOKEN, fakeNotion, paragraph, type FakeBlock, type FakeNotion } from "../helpers/notion.js";
import { commitAll, gitAvailable, makeTempRepo, removeTempRepo } from "../helpers/temp-repo.js";

/** Fixed test keys. Never real ones. */
const KEY = "notion-key-0123456789abcdef0123456789";
const NEXT = "notion-next-0123456789abcdef012345678";
const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "cite", "notion");
const ID = "4472dc6740bc8159a139d142577ef202";
const DASHED = "4472dc67-40bc-8159-a139-d142577ef202";
const PAGE = `notion:${ID}`;
const CLAIM = "Requests time out after 30 seconds.";
const URL_ = `https://app.notion.com/p/Service-limits-${ID}`;

let notion: FakeNotion;
beforeEach(() => {
  notion = fakeNotion({ [ID]: { title: "Service limits", blocks: [paragraph("Timeouts"), paragraph(CLAIM), paragraph("Retries"), paragraph("A failed request is retried 3 times.")] } });
});
afterEach(() => {
  notion.restore();
});

const env = (extra: NodeJS.ProcessEnv = {}): NodeJS.ProcessEnv => ({ NOTION_TOKEN, ...extra });
const refusal = async (run: Promise<unknown>): Promise<string> =>
  run.then(
    () => "no refusal",
    (error: unknown) => (error instanceof Error ? error.message : String(error)),
  );

describe("a page's text", () => {
  const reader = (token: string | undefined = NOTION_TOKEN): ReturnType<typeof notionReader> =>
    notionReader({ tokenEnv: "NOTION_TOKEN" }, { env: { NOTION_TOKEN: token } });

  it("is one line per block, as the golden file holds it", async () => {
    notion.pages[ID] = { title: "T", blocks: JSON.parse(readFileSync(join(FIXTURES, "blocks.json"), "utf8")) as FakeBlock[] };
    const golden = readFileSync(join(FIXTURES, "blocks.txt"), "utf8").replace(/\r\n/g, "\n").replace(/\n$/, "");
    expect((await reader().page(ID))?.text).toBe(golden);
    // A page inside the page, a database and a meeting's transcript are not asked for.
    expect(notion.requests.every((r) => r.endsWith(` Bearer ${NOTION_TOKEN} 2026-03-11`))).toBe(true);
  });

  it("comes with its title and address, and is asked for once", async () => {
    const read = reader();
    expect(await read.page(ID)).toEqual({ text: ["Timeouts", CLAIM, "Retries", "A failed request is retried 3 times."].join("\n"), title: "Service limits", url: URL_ });
    const asked = notion.requests.length;
    expect(asked).toBe(3);
    await read.page(ID);
    expect(notion.requests).toHaveLength(asked);
  });

  it("is not there once the page is in the trash", async () => {
    const page = notion.pages[ID];
    if (page !== undefined) page.in_trash = true;
    expect(await reader().page(ID)).toBeUndefined();
  });

  it("waits out a rate limit, and reads through one outage", async () => {
    notion.failures = [{ status: 429, code: "rate_limited", headers: { "retry-after": "0" } }];
    expect((await reader().page(ID))?.title).toBe("Service limits");
  });

  it.each([
    ["a refused token", { status: 401, code: "unauthorized" }, "notion: Notion refused NOTION_TOKEN (HTTP 401). It may have expired."],
    ["a connection that cannot read content", { status: 403, code: "restricted_resource" }, 'notion: the connection NOTION_TOKEN belongs to cannot read content (HTTP 403). Give it the "Read content" capability.'],
    ["a block's id", { status: 400, code: "validation_error", message: "Provided ID x is a block, not a page. Use the retrieve block API instead" }, `${PAGE} names a block or a database, not a page.`],
    ["any other refusal", { status: 400, code: "validation_error", message: "secret" }, `${PAGE} could not be read: HTTP 400.`],
  ])("stops the run at %s", async (_, failure, message) => {
    notion.failures = [failure];
    expect(await refusal(reader().page(ID))).toBe(message);
  });

  it("stops the run when blocks go unread, rather than read half a page", async () => {
    const page = notion.pages[ID];
    if (page !== undefined) page.blocks[1] = paragraph(CLAIM, paragraph("Nested."));
    const read = reader();
    notion.failures = [];
    const real = globalThis.fetch;
    globalThis.fetch = ((input: string, init?: RequestInit) =>
      input.includes(".1/") ? Promise.resolve(new Response("{}", { status: 404 })) : real(input, init)) as typeof fetch;
    try {
      expect(await refusal(read.page(ID))).toBe(`${PAGE} could not be read: HTTP 404.`);
    } finally {
      globalThis.fetch = real;
    }
  });

  it("names the page when an answer stops halfway", async () => {
    const real = globalThis.fetch;
    const body = new ReadableStream({
      pull: (c) => { c.error(new DOMException("The operation was aborted due to timeout", "TimeoutError")); },
    });
    globalThis.fetch = () => Promise.resolve(new Response(body, { status: 200 }));
    try {
      expect(await refusal(reader().page(ID))).toBe(`${PAGE} could not be read: timed out before the whole answer arrived.`);
    } finally {
      globalThis.fetch = real;
    }
  });

  it("never repeats a token, whatever is wrong with it", async () => {
    expect(await refusal(reader("").page(ID))).toBe('notion: the environment variable NOTION_TOKEN named by "tokenEnv" is not set. Set it.');
    expect(await refusal(reader("ntn_\nsecret").page(ID))).toBe("notion: NOTION_TOKEN holds a character a token cannot, such as a line break. Set it again.");
    expect(notion.requests).toEqual([]);
    expect(await refusal(reader("ntn_wrong").page(ID))).not.toContain("ntn_");
  });

  it("asks for nothing when the id is no Notion id", async () => {
    for (const id of ["1f0c9d2e", DASHED]) {
      expect(await refusal(reader().page(id))).toBe(`notion:${id} is not a page id. Notion's is 32 hexadecimal digits, written here without dashes.`);
    }
    expect(notion.requests).toEqual([]);
  });

  it.each([
    [URL_, ID],
    [`https://www.notion.so/acme/Service-limits-${ID}?pvs=4`, ID],
    [`https://www.notion.so/${ID}#${"a".repeat(32)}`, ID],
    [`https://acme.notion.site/Service-limits-${ID}`, ID],
    [`https://www.notion.so/acme/Service-limits-${ID}/`, ID],
    // A row opened over its database: the page is in the query.
    [`https://www.notion.so/acme/${"b".repeat(32)}?v=${"c".repeat(32)}&p=${ID}&pm=s`, ID],
    [`notion:${DASHED.toUpperCase()}`, ID],
    ["https://acme.notion.site/pricing", null],
    ["https://www.notion.so/", null],
    ["notion:1f0c9d2e", undefined],
    ["https://notion.so.example.com/x", undefined],
    ["https://example.com/notion.so/x", undefined],
    ["docs/guide.md", undefined],
  ])("%s names %s", (address, id) => {
    expect(reader().idOf(address)).toBe(id);
  });
});

describe("a Notion page in every verb", () => {
  let dir = "";
  const put = (rel: string, content: string): void => {
    mkdirSync(dirname(join(dir, rel)), { recursive: true });
    writeFileSync(join(dir, rel), content);
  };
  const text = (rel: string): string => readFileSync(join(dir, rel), "utf8");
  beforeEach(() => {
    dir = makeTempRepo({
      init: gitAvailable(),
      files: {
        "manni.config.yaml": `tools:\n  notion:\n    tokenEnv: NOTION_TOKEN\ncollections:\n  - name: site\n    paths: ["docs/**/*.md"]\n  - name: runbooks\n    paths: ["notion:**"]\n    externalMetadata:\n      - file: runbooks.citations.yaml\n        keys: [citations]\n`,
        "docs/guide.md": "---\ntitle: Guide\n---\n\nRequests time out after 30 seconds, says the runbook.\n",
        "lib/limits.ts": "// Limits.\nexport const TIMEOUT = 30;\n",
        "runbooks.citations.yaml": "{}\n",
      },
    });
    if (gitAvailable()) commitAll(dir, "start");
  });
  afterEach(() => {
    removeTempRepo(dir);
  });
  const edit = (...lines: string[]): void => {
    notion.pages[ID] = { title: "Service limits", blocks: lines.map((line) => paragraph(line)) };
  };
  const add = (over: Partial<AddOptions> = {}): Promise<AddResult> =>
    runAdd({ cwd: dir, page: PAGE, pageLines: { start: 2, end: 2 }, src: "lib/limits.ts:2", id: "timeout", env: env(), ...over });
  const check = (over: Partial<CheckOptions> = {}): Promise<CheckRun> => runCheck({ cwd: dir, inputs: [], env: env(), ...over });
  const page = (run: CheckRun): CheckRun["pages"][number] | undefined => run.pages.find((p) => p.file === PAGE);

  it("is shown by its id, dashed or not, and by its address", async () => {
    for (const named of [PAGE, `notion:${DASHED}`, `${URL_}?pvs=4`]) {
      const shown = await runShow({ cwd: dir, env: env(), page: named, lines: { start: 2, end: 2 } });
      expect(renderShowPretty(shown)).toBe(`${PAGE}  Service limits\n     2  ${CLAIM}`);
    }
  });

  it("holds a claim: pinned, checked, moved, changed without history, accepted and removed", async () => {
    await add({ page: URL_ });
    expect(text("runbooks.citations.yaml")).toContain(PAGE);
    expect(page(await check())).toMatchObject({ title: "Service limits", url: URL_, citations: [{ claim: { status: "current" }, source: { status: "current" } }] });

    edit("New first line.", "Timeouts", CLAIM);
    expect(page(await check())?.citations[0]?.claim).toMatchObject({ status: "moved" });
    await runUpdate({ cwd: dir, inputs: [PAGE], env: env() });

    edit("New first line.", "Timeouts", "Requests time out after 60 seconds.");
    const notices: string[] = [];
    const run = await check({ onNotice: (m) => notices.push(m) });
    expect(page(run)?.citations[0]?.claim?.status).toBe("changed");
    expect(notices).toEqual(["notion keeps no earlier versions manni can read, so its pages are checked without history: no reanchored claims, no diffs."]);
    expect(renderCheckPretty(run, { color: false })).toContain(URL_);
    expect(JSON.parse(renderCheckJson(run))).not.toHaveProperty("pages.0.version");

    await runUpdate({ cwd: dir, inputs: [PAGE], accept: true, env: env() });
    expect(page(await check())?.citations[0]?.claim?.status).toBe("current");
    notion.requests.length = 0;
    expect((await runRemove({ cwd: dir, inputs: [PAGE], only: ["timeout"], env: {} })).removed).toBe(1);
    expect(notion.requests).toEqual([]);
  });

  it("checks its sources offline, with no token and no request", async () => {
    await add();
    put("lib/limits.ts", "// Limits.\nexport const TIMEOUT = 60;\n");
    notion.requests.length = 0;
    const run = await check({ offline: true, env: {} });
    expect(page(run)?.citations[0]).toMatchObject({ claim: { status: "skipped" }, source: { status: "changed" } });
    expect(renderCheckGithub(run)).toContain("file=lib/limits.ts,line=2");
    expect(notion.requests).toEqual([]);
  });

  it("is missing when it is gone or not shared, and an outage is neither", async () => {
    await add();
    const { pages } = notion;
    notion.pages = {};
    const run = await check();
    expect(page(run)?.findings[0]).toMatchObject({ rule: "claim-missing", severity: "warning" });
    expect(page(run)?.findings[0]?.message).toContain(`${PAGE} is not there, or is not shared with the connection NOTION_TOKEN belongs to.`);
    expect(await refusal(runShow({ cwd: dir, env: env(), page: PAGE }))).toBe(`${PAGE} is not there, or is not shared with the connection NOTION_TOKEN belongs to.`);
    notion.pages = pages;
    notion.failures = [{ status: 503 }, { status: 503 }];
    expect(await refusal(check())).toBe(`${PAGE} could not be read: HTTP 503.`);
  });

  it("keeps an encrypted claim, and re-keys it", async () => {
    await add({ env: env({ MANNI_ENCRYPTION_KEY: KEY }), encrypt: false, encryptClaim: true });
    expect(text("runbooks.citations.yaml")).toContain(hashLines(CLAIM, KEY));
    expect((await runKeyRotate({ cwd: dir, inputs: [], to: NEXT, env: env({ MANNI_ENCRYPTION_KEY: KEY }) })).exitCode).toBe(0);
    expect(text("runbooks.citations.yaml")).toContain(hashLines(CLAIM, NEXT));
  });

  it("is a source, named or by address, and never named when encrypted", async () => {
    const cite = (over: Partial<AddOptions> = {}): Promise<AddResult> =>
      add({ page: "docs/guide.md", pageLines: { start: 5, end: 5 }, src: `${URL_}:2`, ...over });
    await cite();
    expect(text("docs/guide.md")).toContain(`repo: notion`);
    const source = async (over: Partial<CheckOptions> = {}): Promise<unknown> => (await check(over)).pages[0]?.citations[0]?.source;
    expect(await source()).toMatchObject({ src: `${PAGE}:2`, status: "current" });
    edit("Timeouts", "Requests time out after 60 seconds.");
    expect(await source()).toMatchObject({ status: "changed" });
    await runRemove({ cwd: dir, inputs: ["docs/guide.md"], only: ["timeout"], env: {} });

    const keyed = env({ MANNI_ENCRYPTION_KEY: KEY });
    await cite({ env: keyed });
    notion.pages = {};
    const run = await check({ env: keyed });
    expect(run.pages[0]?.findings[0]?.message).toContain("missing (the page is not there, or is not shared with the connection NOTION_TOKEN belongs to)");
    expect(renderCheckGithub(run) + renderCheckJson(run) + renderCheckPretty(run, { color: false })).not.toContain(ID);
  });
});
