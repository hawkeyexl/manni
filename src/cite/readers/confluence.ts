/**
 * A Confluence Cloud page as lines of text, and its earlier versions
 * (proposal 0138).
 *
 * The text follows the rule Word documents do: one block is one line, a table
 * row joins its cells with ` | `, and formatting is dropped, so restyling a
 * sentence is not drift. A code block keeps its own lines. An inline comment
 * wraps the words it is about, and is read through, so a reviewer's comment
 * breaks no pin.
 *
 * THE RULE IS A CONTRACT. Changing how a line is built breaks every pin taken
 * under the old one, so the golden files in test/fixtures/cite/confluence/
 * hold it and a change to one is a breaking change.
 *
 * Only reads are made. The token goes to the configured site, and to
 * Atlassian's gateway for a token that only works there.
 */
import { DOMParser } from "@xmldom/xmldom";
import { HTTP_MAX_BYTES, get, isHeaderValue, readCapped } from "../../shared/http.js";
import type { ConfluenceToolConfig } from "../../shared/tools.js";
import { CiteError, PageReadError } from "../errors.js";
import type { GitClient, PageCommit } from "../types.js";

/** How many versions one walk reads before it says the history ended. */
export const MAX_PAGE_VERSIONS = 25;

const GATEWAY = "https://api.atlassian.com/ex/confluence";

type XmlDocument = ReturnType<DOMParser["parseFromString"]>;
type XmlElement = NonNullable<XmlDocument["documentElement"]>;

/** Elements that end one line and start another. */
const BLOCKS = new Set([
  "p", "h1", "h2", "h3", "h4", "h5", "h6", "li", "ul", "ol", "dl", "dt", "dd", "blockquote", "div", "section", "hr",
  "layout", "layout-section", "layout-cell", "structured-macro", "rich-text-body", "task-list", "task", "task-body",
  "adf-extension", "adf-node", "adf-content", "table", "pre",
]);

/** Elements dropped with everything in them: settings, images and copies of what is read elsewhere. */
const DROPPED = new Set([
  "parameter", "image", "emoticon", "placeholder", "task-id", "task-uuid", "task-status", "adf-attribute", "adf-fallback",
  "colgroup", "script", "style",
]);

/** Every run of whitespace, a no-break space included, as one space. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function children(el: XmlElement): XmlElement[] {
  return Array.from(el.childNodes).filter((node): node is XmlElement => node.nodeType === 1);
}

/** A macro's own setting, such as a status lozenge's text. */
function parameter(macro: XmlElement, name: string): string {
  const found = children(macro).find((c) => c.localName === "parameter" && c.getAttribute("ac:name") === name);
  return found?.textContent ?? "";
}

/** The elements called `name` below `el`, not looking inside a nested table. */
function rowsOf(el: XmlElement): XmlElement[] {
  return children(el).flatMap((c) => (c.localName === "tr" ? [c] : c.localName === "table" ? [] : rowsOf(c)));
}

/** Every line of a container, in order. */
function linesOf(container: XmlElement): string[] {
  const lines: string[] = [];
  let open = "";
  const close = (): void => {
    const line = oneLine(open);
    open = "";
    if (line !== "") lines.push(line);
  };
  /** Code keeps its whitespace and its blank lines, without the ones around it. */
  const code = (text: string): void => {
    close();
    const kept = text.replace(/\r\n?/g, "\n").replace(/^\n+/, "").trimEnd();
    if (kept !== "") lines.push(...kept.split("\n"));
  };
  const walk = (el: XmlElement): void => {
    for (const node of Array.from(el.childNodes)) {
      if (node.nodeType === 3 || node.nodeType === 4) {
        open += node.nodeValue ?? "";
        continue;
      }
      if (node.nodeType !== 1) continue;
      const child = node as XmlElement;
      const name = child.localName ?? "";
      if (DROPPED.has(name)) continue;
      if (name === "br") open += " ";
      // A date is stored as its value and nothing else.
      else if (name === "time") open += child.getAttribute("datetime") ?? "";
      else if (name === "pre") code(child.textContent ?? "");
      else if (name === "plain-text-body") code(child.textContent ?? "");
      // A link with no text of its own shows the title of the page it names.
      else if (name === "link") {
        const body = children(child).some((c) => /link-body$/.test(c.localName ?? ""));
        if (body) walk(child);
        else open += children(child)[0]?.getAttribute("ri:content-title") ?? "";
      } else if (name === "structured-macro" && child.getAttribute("ac:name") === "status") {
        open += parameter(child, "title");
      } else if (name === "table") {
        close();
        for (const row of rowsOf(child)) {
          const cells = children(row).map((cell) => oneLine(linesOf(cell).join(" ")));
          if (cells.some((cell) => cell !== "")) lines.push(cells.join(" | "));
        }
      } else if (BLOCKS.has(name)) {
        close();
        walk(child);
        close();
      } else walk(child);
    }
  };
  walk(container);
  close();
  return lines;
}

/** A page body in Confluence's storage format as lines joined with LF, or undefined when it does not parse. */
export function storageText(storage: string): string | undefined {
  try {
    if (/<!DOCTYPE/i.test(storage.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, ""))) return undefined;
    // Read as XHTML, because the format uses HTML's named characters.
    const root = new DOMParser({
      onError: (level, message) => {
        if (level !== "warning") throw new Error(message);
      },
    }).parseFromString(
      `<root xmlns="http://www.w3.org/1999/xhtml" xmlns:ac="urn:ac" xmlns:ri="urn:ri">${storage}</root>`,
      "application/xhtml+xml",
    ).documentElement;
    return root === null ? undefined : linesOf(root).join("\n");
  } catch {
    return undefined;
  }
}

/** One page as it is, or as it was. */
export interface ConfluencePage {
  text: string;
  title: string;
  version: string;
  url: string;
}

export interface ConfluenceReader {
  /** The page, or undefined when the site has none the token can see. */
  page(id: string): Promise<ConfluencePage | undefined>;
  /** The page's versions, in the shape the history walk reads commits in. */
  history(id: string): GitClient;
  /** `<id>` for an address of a page on this site, undefined for any other address. */
  idOf(url: string): string | undefined;
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The value at `path` in a parsed answer, whatever shape it turned out to have. */
function field(value: unknown, ...path: string[]): unknown {
  return path.reduce<unknown>((at, key) => (isMapping(at) ? at[key] : undefined), value);
}

const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value) : "");

/**
 * Whether a 404 is the site declining the token rather than missing the page.
 * Atlassian answers a wrong or expired token with a bare `Not Found`, and a
 * page it does not have with `Cannot find a page with id […]`.
 */
function declined(body: unknown): boolean {
  const errors = field(body, "errors");
  const title = Array.isArray(errors) ? text(field(errors[0], "title")) : "";
  return !title.startsWith("Cannot find");
}

export function confluenceReader(
  config: ConfluenceToolConfig,
  /**
   * `unset` is what a run with an empty token variable is told to do.
   * `gateway` is for tests, which have no Atlassian to ask.
   */
  opts: { env: NodeJS.ProcessEnv; gateway?: string; unset?: string },
): ConfluenceReader {
  const { url: site, tokenEnv } = config;
  /** Where requests go, settled by the first one that a token is accepted at. */
  let api = `${site}/api/v2`;
  let settled = false;

  const authorization = (): string | undefined => {
    if (tokenEnv === undefined) return undefined;
    const token = opts.env[tokenEnv]?.trim();
    if (token === undefined || token === "") {
      throw new CiteError(
        `confluence: the environment variable ${tokenEnv} named by "tokenEnv" is not set. ${opts.unset ?? "Set it."}`,
      );
    }
    // Named by its variable alone. Whatever is wrong with the value, it is not said.
    if (!isHeaderValue(token)) {
      throw new CiteError(`confluence: ${tokenEnv} holds a character a token cannot, such as a line break. Set it again.`);
    }
    return token.includes(":") ? `Basic ${Buffer.from(token).toString("base64")}` : `Bearer ${token}`;
  };

  /** The gateway's address for this site, which a token with scopes needs. */
  const gatewayApi = async (): Promise<string | undefined> => {
    const { hostname, origin } = new URL(site);
    if (opts.gateway === undefined && !hostname.endsWith(".atlassian.net")) return undefined;
    const res = await get(`${origin}/_edge/tenant_info`, { accept: "application/json" });
    if (res instanceof Error || !res.ok) return undefined;
    const cloudId = text(field(parse(await readCapped(res)), "cloudId"));
    return /^[\w-]+$/.test(cloudId) ? `${opts.gateway ?? GATEWAY}/${cloudId}/wiki/api/v2` : undefined;
  };

  /** One answer's JSON, or undefined for a page or version that is not there. */
  const ask = async (label: string, path: string): Promise<unknown> => {
    const auth = authorization();
    const request = async (base: string): Promise<{ body: unknown } | { missing: true } | { refused: number }> => {
      const res = await get(`${base}${path}`, {
        accept: "application/json",
        retryLimited: true,
        ...(auth === undefined ? {} : { authorization: auth }),
      });
      if (res instanceof Error) throw new PageReadError(`${label} could not be read: ${res.message}.`);
      const read = await readCapped(res);
      if (read === undefined) {
        throw new PageReadError(`${label} is too large: the response exceeds the ${String(HTTP_MAX_BYTES)}-byte limit.`);
      }
      if (res.status === 401 || res.status === 403) return { refused: res.status };
      if (res.status === 404) return auth !== undefined && declined(parse(read)) ? { refused: 404 } : { missing: true };
      if (!res.ok) throw new PageReadError(`${label} could not be read: HTTP ${String(res.status)}.`);
      return { body: parse(read) };
    };
    let answer = await request(api);
    if ("refused" in answer && auth !== undefined && !settled) {
      const other = await gatewayApi();
      const second = other === undefined ? undefined : await request(other);
      if (other !== undefined && second !== undefined && !("refused" in second)) {
        api = other;
        answer = second;
      }
    }
    if ("refused" in answer) {
      const status = `HTTP ${String(answer.refused)}`;
      throw new CiteError(
        tokenEnv === undefined
          ? `confluence: the site refused an anonymous request (${status}). Set tools.confluence.tokenEnv.`
          : `confluence: the site refused ${tokenEnv} (${status}).`,
      );
    }
    settled = true;
    return "missing" in answer ? undefined : answer.body;
  };

  const bodyText = (label: string, storage: unknown): string => {
    const read = typeof storage === "string" ? storageText(storage) : undefined;
    if (read === undefined) throw new PageReadError(`${label} could not be read: its body is not in a format manni can read.`);
    return read;
  };

  const load = async (id: string): Promise<ConfluencePage | undefined> => {
    const label = `confluence:${id}`;
    const answer = await ask(label, `/pages/${id}?body-format=storage`);
    if (answer === undefined) return undefined;
    return {
      text: bodyText(label, field(answer, "body", "storage", "value")),
      title: text(field(answer, "title")),
      version: text(field(answer, "version", "number")),
      url: `${site}${text(field(answer, "_links", "webui"))}`,
    };
  };

  const pages = new Map<string, Promise<ConfluencePage | undefined>>();
  const page = (id: string): Promise<ConfluencePage | undefined> => {
    const held = pages.get(id) ?? load(id);
    pages.set(id, held);
    return held;
  };

  /** Each page's history, made once, so every citation of it reads the versions already fetched. */
  const histories = new Map<string, GitClient>();
  const history = (id: string): GitClient => {
    const held = histories.get(id) ?? versionsOf(id);
    histories.set(id, held);
    return held;
  };

  const versionsOf = (id: string): GitClient => {
    let listed: ReturnType<NonNullable<GitClient["pageCommits"]>> | undefined;
    /** The bodies read so far, by version; undefined for one that does not parse, or is gone. */
    const bodies = new Map<string, string | undefined>();
    const hold = (version: string, storage: unknown): void => {
      bodies.set(version, typeof storage === "string" ? storageText(storage) : undefined);
    };
    const list = async (cap: number): Promise<{ commits: PageCommit[]; shallow: boolean; truncated: boolean }> => {
      const limit = Math.min(cap, MAX_PAGE_VERSIONS);
      const answer = await ask(`confluence:${id}`, `/pages/${id}/versions?body-format=storage&limit=${String(limit)}`);
      const results = field(answer, "results");
      const commits = (Array.isArray(results) ? (results as unknown[]) : []).slice(0, limit).map((item): PageCommit => {
        const sha = text(field(item, "number"));
        const storage = field(item, "page", "body", "storage", "value");
        if (typeof storage === "string") hold(sha, storage);
        return { sha, subject: text(field(item, "message")) };
      });
      const oldest = commits[commits.length - 1]?.sha;
      return { commits, shallow: false, truncated: oldest !== undefined && oldest !== "1" };
    };
    return {
      available: () => Promise.resolve(true),
      head: () => Promise.resolve(null),
      lsFiles: () => Promise.resolve([]),
      showFile: async (version) => {
        // An entry may carry a commit by hand, which is no version.
        if (!/^\d+$/.test(version)) return { missing: "commit" };
        // A version nobody can read, or one since deleted, says nothing about a pin.
        if (!bodies.has(version)) {
          const answer = await ask(`confluence:${id}`, `/pages/${id}?body-format=storage&version=${version}`);
          hold(version, field(answer, "body", "storage", "value"));
        }
        const read = bodies.get(version);
        return read === undefined ? { missing: "unreadable" } : { text: read };
      },
      subjectsSince: () => Promise.resolve([]),
      diffSince: () => Promise.resolve(""),
      pageCommits: (_path, cap) => (listed ??= list(cap)),
    };
  };

  const idOf = (address: string): string | undefined => {
    if (!address.startsWith(`${site}/`)) return undefined;
    const parsed = new URL(address);
    return (
      /\/pages\/(?:edit(?:-v2)?\/)?(\d+)(?:\/|$)/.exec(parsed.pathname)?.[1] ??
      /^\d+$/.exec(parsed.searchParams.get("pageId") ?? "")?.[0]
    );
  };

  return { page, history, idOf };
}

function parse(json: string | undefined): unknown {
  try {
    return JSON.parse(json ?? "");
  } catch {
    return undefined;
  }
}
