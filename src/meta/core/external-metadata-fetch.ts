/**
 * Fetch a remote manifest (proposal 0038).
 *
 * A manifest named by URL is fetched at the start of every run and never
 * cached: it is data that changes with every page, and a stale copy validates
 * the corpus against the wrong values. The bounds are the schema fetch's —
 * the same timeout, the same body cap, one narrow retry — because they exist
 * for the same reason there (0008 § stress test 4), and a manifest is
 * smaller than most schemas.
 *
 * The credential, when there is one, comes from the environment and is sent
 * as a bearer token to the origin the config named and nowhere else. It
 * never appears in a message: every error here names the URL and the status,
 * and the URL was checked at config time to carry no userinfo.
 */
import { HTTP_MAX_BYTES, HTTP_TIMEOUT_MS, get, readCapped } from "../../shared/http.js";
import { DocmetaError } from "../types.js";

/** Default network timeout, matching the schema fetch. */
export const EXTERNAL_METADATA_FETCH_TIMEOUT_MS = HTTP_TIMEOUT_MS;

/** Body cap, matching the schema fetch. */
export const EXTERNAL_METADATA_FETCH_MAX_BYTES = HTTP_MAX_BYTES;

export interface ExternalMetadataFetchOptions {
  /** Environment variable holding a bearer token. Absent means an anonymous request. */
  tokenEnv?: string;
  timeoutMs?: number;
  maxBytes?: number;
  /** `--offline` / `offline:`: refuse rather than fetch. */
  offline?: boolean;
  /** For tests: the environment to read `tokenEnv` from. Defaults to `process.env`. */
  env?: Record<string, string | undefined>;
}

/** Fetch one remote manifest. Resolves to its text; throws `DocmetaError`. */
export async function fetchExternalMetadata(
  url: string,
  opts: ExternalMetadataFetchOptions = {},
): Promise<string> {
  if (opts.offline) {
    throw new DocmetaError(
      `Manifest ${url} is remote and the run is offline. Vendor it to a path, or drop --offline.`,
    );
  }
  const timeoutMs = opts.timeoutMs ?? EXTERNAL_METADATA_FETCH_TIMEOUT_MS;
  const maxBytes = opts.maxBytes ?? EXTERNAL_METADATA_FETCH_MAX_BYTES;
  const env = opts.env ?? process.env;
  let token: string | undefined;
  if (opts.tokenEnv !== undefined) {
    token = env[opts.tokenEnv];
    if (token === undefined || token === "") {
      throw new DocmetaError(
        `Manifest ${url}: the environment variable ${opts.tokenEnv} named by "tokenEnv" is not set.`,
      );
    }
  }

  const res = await get(url, {
    accept: "text/plain, application/x-yaml, */*",
    timeoutMs,
    ...(token === undefined ? {} : { authorization: `Bearer ${token}` }),
  });
  if (res instanceof Error) {
    throw new DocmetaError(
      `Manifest ${url} could not be fetched: ${res.message}`,
    );
  }
  if (!res.ok) {
    const hint =
      res.status === 404 && token === undefined
        ? " (a private file answers 404 without a token; set \"tokenEnv\")"
        : res.status === 404
          ? " (a private file answers 404 without a valid token)"
          : "";
    throw new DocmetaError(
      `Manifest ${url} could not be fetched: HTTP ${res.status}${hint}.`,
    );
  }
  const text = await readCapped(res, maxBytes);
  if (text instanceof Error) {
    throw new DocmetaError(`Manifest ${url} could not be fetched: ${text.message}`);
  }
  if (text === undefined) {
    throw new DocmetaError(
      `Manifest ${url} is too large: the response exceeds the ${maxBytes}-byte limit.`,
    );
  }
  return text;
}
