/**
 * A stand-in for Notion's API. Its address is fixed, so `fetch` is replaced
 * rather than pointed at a server, and any other address fails the test. It
 * answers as the real API does, three blocks at a time so paging is exercised.
 */
import { vi } from "vitest";

export const NOTION_TOKEN = "ntn_test-token";
const API = "https://api.notion.com/v1";

/** A block as the API gives it, with its children in place. */
export type FakeBlock = { type: string; children?: FakeBlock[] } & Record<string, unknown>;

export interface FakeNotionPage {
  title: string;
  blocks: FakeBlock[];
  in_trash?: boolean;
}

export interface FakeNotion {
  /** Every request, as `<path> <authorization> <notion-version>`. */
  requests: string[];
  pages: Record<string, FakeNotionPage>;
  /** Answers to give before any real one. */
  failures: { status: number; code?: string; message?: string; headers?: Record<string, string> }[];
  restore: () => void;
}

export const paragraph = (text: string, ...children: FakeBlock[]): FakeBlock => ({
  type: "paragraph",
  paragraph: { rich_text: [{ type: "text", plain_text: text }] },
  children,
});

export function fakeNotion(pages: Record<string, FakeNotionPage> = {}): FakeNotion {
  const notion: FakeNotion = { requests: [], pages, failures: [], restore: () => undefined };
  const refuse = (status: number, code: string, message: string, headers?: Record<string, string>): Response =>
    new Response(JSON.stringify({ object: "error", status, code, message }), { status, headers });
  const answer = (url: URL, headers: Headers): Response => {
    const failure = notion.failures.shift();
    if (failure !== undefined) return refuse(failure.status, failure.code ?? "", failure.message ?? "", failure.headers);
    if (headers.get("authorization") !== `Bearer ${NOTION_TOKEN}`) return refuse(401, "unauthorized", "API token is invalid.");
    const [, kind, id = "", list] = /^\/v1\/(pages|blocks)\/([\w.-]+)(\/children)?$/.exec(url.pathname) ?? [];
    // A child block's id is its page's and its place: `<page>.0.2`.
    const [key = "", ...path] = id.split(".");
    const page = notion.pages[key];
    if (page === undefined) {
      return refuse(404, "object_not_found", `Could not find page with ID: ${id}. Make sure the relevant pages and databases are shared with your integration "docs".`);
    }
    if (kind === "pages") {
      const title = { id: "title", type: "title", title: [{ type: "text", plain_text: page.title }] };
      return Response.json({ object: "page", id, in_trash: page.in_trash ?? false, properties: { Owner: { type: "people" }, Name: title }, url: `https://app.notion.com/p/${page.title.replace(/ /g, "-")}-${id}` });
    }
    if (list === undefined) return refuse(404, "object_not_found", "");
    const blocks = path.reduce<FakeBlock[]>((at, n) => at[Number(n)]?.children ?? [], page.blocks);
    const from = Number(url.searchParams.get("start_cursor") ?? "0");
    const results = blocks
      .map(({ children, ...block }, i) => ({ object: "block", id: `${id}.${String(i)}`, has_children: (children ?? []).length > 0, ...block }))
      .slice(from, from + 3);
    const more = from + 3 < blocks.length;
    return Response.json({ object: "list", results, has_more: more, next_cursor: more ? String(from + 3) : null });
  };
  const spy = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
    const url = new URL(input instanceof Request ? input.url : input);
    const headers = new Headers(init?.headers);
    if (!url.href.startsWith(`${API}/`)) return Promise.reject(new Error(`a request to ${url.host}`));
    notion.requests.push(`${url.pathname}${url.search} ${headers.get("authorization") ?? "-"} ${headers.get("notion-version") ?? "-"}`);
    return Promise.resolve(answer(url, headers));
  });
  notion.restore = () => {
    spy.mockRestore();
  };
  return notion;
}
