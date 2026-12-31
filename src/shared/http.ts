/**
 * One bounded GET, for data a run reads from another host: a remote manifest
 * (proposal 0038) or a page in another system (proposal 0138).
 *
 * The bounds are the same for both: a timeout, a body cap, and one retry on a
 * failure that can heal. A credential goes to the origin the caller named and
 * nowhere else, so a redirect to another host is followed without it. Nothing
 * here composes a message, so nothing here can put a credential in one.
 */

/** Default network timeout. */
export const HTTP_TIMEOUT_MS = 10_000;

/** Default body cap. */
export const HTTP_MAX_BYTES = 5 * 1024 * 1024;

/** Redirects followed before giving up. */
const MAX_REDIRECTS = 5;

/** Backoff before the single retry. */
const RETRY_DELAY_MS = 500;

/** The longest `Retry-After` a run waits for. A longer one is not waited out. */
const MAX_RETRY_AFTER_MS = 10_000;

export interface GetOptions {
  accept: string;
  /** The `Authorization` header, sent to the URL's own origin only. */
  authorization?: string;
  timeoutMs?: number;
  /** Headers that hold no credential, sent wherever the request goes. */
  headers?: Record<string, string>;
  /** Also retry a 429, after its `Retry-After`. */
  retryLimited?: boolean;
  /** The longest `Retry-After` this request waits for. */
  maxRetryAfterMs?: number;
}

/** The answer, or the `Error` a network failure or timeout raised. */
export async function get(url: string, given: GetOptions): Promise<Response | Error> {
  // A header is sent without the whitespace around it. What is left is checked
  // apart from the request, because the runtime's own refusal quotes the value,
  // and the value is the credential. No retry would heal it.
  const authorization = given.authorization?.trim();
  if (!isHeaderValue(authorization ?? "")) return new Error("the credential is not a valid header value");
  const opts = authorization === undefined ? given : { ...given, authorization };
  const first = await requestWithRedirects(url, opts);
  // One retry, on the failures that can heal. A 4xx will not, and retrying it
  // only doubles the time to the same answer.
  const limited = !(first instanceof Error) && first.status === 429 && opts.retryLimited === true;
  if (!(first instanceof Error) && first.status < 500 && !limited) return first;
  let wait = RETRY_DELAY_MS;
  if (!(first instanceof Error)) {
    const after = Number(first.headers.get("retry-after") ?? "0") * 1000;
    if (limited && Number.isFinite(after)) wait = Math.min(Math.max(after, wait), opts.maxRetryAfterMs ?? MAX_RETRY_AFTER_MS);
    await first.body?.cancel();
  }
  await new Promise((r) => setTimeout(r, wait));
  return requestWithRedirects(url, opts);
}

/**
 * GET with manual redirect handling, so the credential follows only a
 * same-origin redirect. A cross-origin hop is followed without it, the way
 * browsers and curl behave; if the data lives where the credential does not
 * reach, the 401 that results is reported rather than the credential leaked.
 */
async function requestWithRedirects(url: string, opts: GetOptions): Promise<Response | Error> {
  const origin = new URL(url).origin;
  const timeoutMs = opts.timeoutMs ?? HTTP_TIMEOUT_MS;
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const sameOrigin = new URL(current).origin === origin;
    const headers: Record<string, string> = { ...opts.headers, accept: opts.accept };
    if (opts.authorization !== undefined && sameOrigin) headers.authorization = opts.authorization;
    let res: Response;
    try {
      res = await fetch(current, {
        headers,
        redirect: "manual",
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (err) {
      const isAbort = err instanceof Error && err.name === "TimeoutError";
      return isAbort
        ? new Error(`timed out after ${timeoutMs}ms`)
        : new Error(err instanceof Error ? err.message : String(err));
    }
    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get("location");
      if (location === null) return res;
      await res.body?.cancel();
      current = new URL(location, current).toString();
      continue;
    }
    return res;
  }
  return new Error(`more than ${MAX_REDIRECTS} redirects`);
}

/** Whether a header can hold `value`: Latin-1, and no control character but a tab. */
export function isHeaderValue(value: string): boolean {
  return /^[\t\x20-\x7e\x80-\xff]*$/.test(value);
}

/**
 * A body as text, undefined once it exceeds `maxBytes`, or the `Error` that cut
 * it short: the request's timeout covers the body too. Content-length is advisory.
 */
export async function readCapped(res: Response, maxBytes: number = HTTP_MAX_BYTES): Promise<string | undefined | Error> {
  const body = res.body;
  if (!body) return "";
  // `Response.body` is typed `ReadableStream<any>`; name the chunk type once
  // at the boundary, as the schema fetch does, so the cap is counted in
  // numbers rather than `any` arithmetic.
  const reader = body.getReader() as ReadableStreamDefaultReader<Uint8Array>;
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value }: { done: boolean; value?: Uint8Array } =
        await reader.read();
      if (done || value === undefined) break;
      total += value.byteLength;
      if (total > maxBytes) {
        await reader.cancel();
        return undefined;
      }
      chunks.push(value);
    }
  } catch (err) {
    if (err instanceof Error && err.name === "TimeoutError") return new Error("timed out before the whole answer arrived");
    return new Error(err instanceof Error ? err.message : String(err));
  }
  return Buffer.concat(chunks).toString("utf8");
}
