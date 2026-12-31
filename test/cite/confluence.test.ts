/** The Confluence reader (proposal 0138): the text rule, the requests, and what each refusal says. */
import { afterEach, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { confluenceReader, storageText, type ConfluenceReader } from "../../src/cite/readers/confluence.js";
import { TOKEN, fakeConfluence, type FakeSite } from "../helpers/confluence.js";

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "cite", "confluence");
const golden = (name: string): string => readFileSync(join(FIXTURES, name), "utf8").replace(/\r\n/g, "\n");

let site: FakeSite | undefined;
afterEach(async () => {
  await site?.close();
  site = undefined;
});

const PAGES = { "12345": { title: "Service limits", versions: ["<p>Ten.</p>", "<p>Twenty.</p>", "<p>Thirty.</p>"] } };

async function reader(token: string | undefined = TOKEN, gateway = false): Promise<{ site: FakeSite; read: ConfluenceReader }> {
  site = await fakeConfluence(structuredClone(PAGES));
  return {
    site,
    read: confluenceReader(
      { url: site.url, tokenEnv: "CONFLUENCE_TOKEN" },
      { env: { CONFLUENCE_TOKEN: token }, ...(gateway ? { gateway: `${site.origin}/gateway` } : {}) },
    ),
  };
}

describe("storageText", () => {
  // The rule every pin on a Confluence page rests on. A change here is a breaking change.
  it("reads one line per block", () => {
    expect(storageText(golden("blocks.xml"))).toBe(golden("blocks.txt").trimEnd());
  });

  it("reads an empty page as no text, and broken markup as unreadable", () => {
    expect(storageText("")).toBe("");
    expect(storageText("<p>open")).toBeUndefined();
    expect(storageText('<!DOCTYPE x [<!ENTITY a "b">]><p>a</p>')).toBeUndefined();
    expect(storageText("<ac:structured-macro ac:name=\"code\"><ac:plain-text-body><![CDATA[<!DOCTYPE html>]]></ac:plain-text-body></ac:structured-macro>")).toBe("<!DOCTYPE html>");
  });
});

describe("reading a page", () => {
  it("returns its text, title, version and address, and asks once", async () => {
    const { site, read } = await reader();
    const want = { text: "Thirty.", title: "Service limits", version: "3", url: `${site.url}/spaces/ENG/pages/12345/Page` };
    expect(await read.page("12345")).toEqual(want);
    expect(await read.page("12345")).toEqual(want);
    expect(site.requests).toHaveLength(1);
  });

  it("is undefined for a page the site does not have", async () => {
    const { read } = await reader();
    expect(await read.page("404")).toBeUndefined();
  });

  it("reads a rejected token as a refusal, never as a missing page", async () => {
    const { read } = await reader("maya@example.com:expired");
    const error = await read.page("12345").catch((e: unknown) => String(e));
    expect(error).toContain("confluence: the site refused CONFLUENCE_TOKEN (HTTP 404).");
    expect(error).not.toContain("expired");
  });

  it("tries Atlassian's gateway once for a token the site declines, and stays there", async () => {
    const { site, read } = await reader(TOKEN, true);
    site.accepts = "only-the-gateway-takes-the-real-one";
    expect((await read.page("12345"))?.text).toBe("Thirty.");
    expect(await read.page("404")).toBeUndefined();
    const paths = site.requests.map((r) => r.split("?")[0]?.split(" ")[0]);
    expect(paths).toEqual([
      "/wiki/api/v2/pages/12345",
      "/_edge/tenant_info",
      "/gateway/cloud-1/wiki/api/v2/pages/12345",
      "/gateway/cloud-1/wiki/api/v2/pages/404",
    ]);
    // The cloud id lookup is public, so it carries no token.
    expect(site.requests[1]).toMatch(/ -$/);
  });

  it.each([401, 403])("says which variable the site refused on HTTP %i", async (status) => {
    const { site, read } = await reader();
    site.failures = [{ status }];
    await expect(read.page("12345")).rejects.toThrow(`confluence: the site refused CONFLUENCE_TOKEN (HTTP ${String(status)}).`);
  });

  it("waits out one 429, and gives up on a second failure", async () => {
    const { site, read } = await reader();
    site.failures = [{ status: 429, headers: { "retry-after": "0" } }];
    expect((await read.page("12345"))?.text).toBe("Thirty.");
    site.failures = [{ status: 503 }, { status: 503 }];
    await expect(read.page("67890")).rejects.toThrow("confluence:67890 could not be read: HTTP 503.");
  });

  it("refuses a body over the limit", async () => {
    const { site, read } = await reader();
    site.failures = [{ status: 200, body: "x".repeat(5 * 1024 * 1024 + 1) }];
    await expect(read.page("12345")).rejects.toThrow("confluence:12345 is too large: the response exceeds the 5242880-byte limit.");
  });

  it("does not send the token to another host", async () => {
    const seen: (string | undefined)[] = [];
    const other = createServer((req, res) => {
      seen.push(req.headers.authorization);
      res.writeHead(404).end("{}");
    });
    await new Promise<void>((done) => other.listen(0, "127.0.0.1", done));
    const { site, read } = await reader();
    site.failures = [{ status: 302, headers: { location: `http://127.0.0.1:${String((other.address() as AddressInfo).port)}/x` } }];
    await read.page("12345").catch(() => undefined);
    other.close();
    expect(seen).toEqual([undefined]);
  });

  it.each([
    ["a line break", "abc\ndef-secret"],
    ["a null", "abc\u0000def-secret"],
    ["a character no header can hold", "abc\u201cdef-secret"],
  ])("never repeats a token that holds %s", async (_, token) => {
    const { site, read } = await reader(token);
    const said = await read.page("12345").catch((e: unknown) => String(e));
    expect(said).toContain("confluence: CONFLUENCE_TOKEN holds a character a token cannot, such as a line break. Set it again.");
    expect(said).not.toContain("secret");
    expect(site.requests).toEqual([]);
  });

  it("names the variable when it is empty, and asks nothing", async () => {
    const { site, read } = await reader("");
    await expect(read.page("12345")).rejects.toThrow(
      'confluence: the environment variable CONFLUENCE_TOKEN named by "tokenEnv" is not set. Set it.',
    );
    expect(site.requests).toEqual([]);
  });
});

describe("a page's history", () => {
  it("lists versions newest first, and reads each from the one answer", async () => {
    const { site, read } = await reader();
    const git = read.history("12345");
    const listed = await git.pageCommits?.("confluence:12345", 256);
    expect(listed).toEqual({
      commits: [
        { sha: "3", subject: "edit 3" },
        { sha: "2", subject: "edit 2" },
        { sha: "1", subject: "edit 1" },
      ],
      shallow: false,
      truncated: false,
    });
    expect(await git.showFile("1", "")).toEqual({ text: "Ten." });
    expect(site.requests).toHaveLength(1);
  });

  it("says a version it cannot read, or that was deleted, is unreadable", async () => {
    const { site, read } = await reader();
    site.pages["12345"] = { title: "T", versions: ["<p>Ten.</p>", "<p>broken", "<p>Thirty.</p>"] };
    const git = read.history("12345");
    await git.pageCommits?.("", 256);
    expect(await git.showFile("2", "")).toEqual({ missing: "unreadable" });
    expect(await git.showFile("1", "")).toEqual({ text: "Ten." });
    expect(await git.showFile("9", "")).toEqual({ missing: "unreadable" });
  });

  it("says the same when a version is asked for before the list", async () => {
    const { site, read } = await reader();
    site.pages["12345"] = { title: "T", versions: ["<p>Ten.</p>", "<p>broken", "<p>Thirty.</p>"] };
    expect(await read.history("12345").showFile("2", "")).toEqual({ missing: "unreadable" });
    expect(await read.history("12345").showFile("1", "")).toEqual({ text: "Ten." });
    // An outage is still an outage, not a version nobody can read.
    site.failures = [{ status: 503 }, { status: 503 }];
    await expect(read.history("12345").showFile("3", "")).rejects.toThrow("confluence:12345 could not be read: HTTP 503.");
  });

  it("reads at most 25 versions, and says the list was cut", async () => {
    const { site, read } = await reader();
    site.pages["12345"] = { title: "Long", versions: Array.from({ length: 30 }, (_, i) => `<p>${String(i + 1)}</p>`) };
    const listed = await read.history("12345").pageCommits?.("", 256);
    expect(listed?.commits).toHaveLength(25);
    expect(listed?.truncated).toBe(true);
  });
});

describe("a page's address", () => {
  it.each([
    ["/spaces/ENG/pages/12345/Service+limits", "12345"],
    ["/spaces/ENG/pages/12345", "12345"],
    ["/spaces/ENG/pages/edit-v2/12345", "12345"],
    ["/pages/viewpage.action?pageId=12345", "12345"],
    ["/spaces/ENG/overview", undefined],
  ])("reads the id from %s", (path, id) => {
    const read = confluenceReader({ url: "https://acme.atlassian.net/wiki" }, { env: {} });
    expect(read.idOf(`https://acme.atlassian.net/wiki${path}`)).toBe(id);
    expect(read.idOf(`https://other.atlassian.net/wiki${path}`)).toBeUndefined();
  });
});
