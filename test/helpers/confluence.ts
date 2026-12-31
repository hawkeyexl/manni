/**
 * A stand-in for a Confluence Cloud site, on loopback. It answers the three
 * requests the reader makes the way the real API does, a bare `Not Found` for
 * a token it does not accept included.
 */
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";

export const TOKEN = "maya@example.com:test-token";

export interface FakePage {
  title: string;
  /** Storage bodies, oldest first. Version 1 is the first. */
  versions: string[];
}

export interface FakeSite {
  url: string;
  origin: string;
  /** Every request, as `<path> <authorization or ->`. */
  requests: string[];
  pages: Record<string, FakePage>;
  /** Answers to give before any real one, by status. */
  failures: { status: number; headers?: Record<string, string>; body?: string }[];
  /** The token accepted at the site itself; the gateway always takes `TOKEN`. */
  accepts: string | undefined;
  close: () => Promise<void>;
}

const basic = (token: string): string => `Basic ${Buffer.from(token).toString("base64")}`;
const notFound = (title: string): string => JSON.stringify({ errors: [{ status: 404, code: "NOT_FOUND", title, detail: null }] });

export async function fakeConfluence(pages: Record<string, FakePage> = {}): Promise<FakeSite> {
  const site: FakeSite = { url: "", origin: "", requests: [], pages, failures: [], accepts: TOKEN, close: () => Promise.resolve() };
  const answer = (req: IncomingMessage): { status: number; body: string; headers?: Record<string, string> } => {
    const url = new URL(req.url ?? "/", site.origin);
    const auth = req.headers.authorization;
    site.requests.push(`${url.pathname}${url.search} ${auth ?? "-"}`);
    if (url.pathname === "/_edge/tenant_info") return { status: 200, body: JSON.stringify({ cloudId: "cloud-1" }) };
    const failure = site.failures.shift();
    if (failure !== undefined) return { status: failure.status, body: failure.body ?? "", headers: failure.headers };
    const gateway = url.pathname.startsWith("/gateway/cloud-1/");
    const accepted = gateway ? TOKEN : site.accepts;
    if (accepted !== undefined && auth !== basic(accepted)) return { status: 404, body: notFound("Not Found") };
    const [, id = "", list] = /\/wiki\/api\/v2\/pages\/([\w-]+)(\/versions)?$/.exec(url.pathname) ?? [];
    const page = site.pages[id];
    if (page === undefined) return { status: 404, body: notFound(`Cannot find a page with id [${id}]`) };
    const storage = (n: number): unknown => ({ storage: { representation: "storage", value: page.versions[n - 1] } });
    if (list !== undefined) {
      const limit = Number(url.searchParams.get("limit") ?? "25");
      const results = page.versions
        .map((_, i) => ({ number: i + 1, message: `edit ${String(i + 1)}`, page: { id, body: storage(i + 1) } }))
        .reverse()
        .slice(0, limit);
      return { status: 200, body: JSON.stringify({ results }) };
    }
    const version = Number(url.searchParams.get("version") ?? String(page.versions.length));
    if (page.versions[version - 1] === undefined) return { status: 404, body: notFound("Cannot find version") };
    return {
      status: 200,
      body: JSON.stringify({ id, title: page.title, version: { number: version }, body: storage(version), _links: { webui: `/spaces/ENG/pages/${id}/Page` } }),
    };
  };
  const server: Server = createServer((req, res) => {
    const { status, body, headers } = answer(req);
    res.writeHead(status, { "content-type": "application/json", ...headers });
    res.end(body);
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  site.origin = `http://127.0.0.1:${String((server.address() as AddressInfo).port)}`;
  site.url = `${site.origin}/wiki`;
  site.close = () =>
    new Promise((done) => {
      server.closeAllConnections();
      server.close(() => {
        done();
      });
    });
  return site;
}
