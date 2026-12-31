/**
 * What the readers of other systems share (proposals 0138 and 0139): the
 * token, one JSON answer, and how a block's text becomes lines.
 */
import { HTTP_MAX_BYTES, get, isHeaderValue, readCapped, type GetOptions } from "../../shared/http.js";
import { CiteError, PageReadError } from "../errors.js";

/** Every run of whitespace, a no-break space included, as one space. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Code keeps its whitespace and its blank lines, without the ones around it. */
export function codeLines(text: string): string[] {
  const kept = text.replace(/\r\n?/g, "\n").replace(/^\n+/, "").trimEnd();
  return kept === "" ? [] : kept.split("\n");
}

/** A table row's cells on one line, or nothing for a row with no text. */
export function rowLines(cells: readonly string[]): string[] {
  return cells.some((cell) => cell !== "") ? [cells.join(" | ")] : [];
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** The value at `path` in a parsed answer, whatever shape it turned out to have. */
export function field(value: unknown, ...path: string[]): unknown {
  return path.reduce<unknown>((at, key) => (isMapping(at) ? at[key] : undefined), value);
}

/** The list at `path` in a parsed answer, empty for anything else. */
export function list(value: unknown, ...path: string[]): unknown[] {
  const found = field(value, ...path);
  return Array.isArray(found) ? (found as unknown[]) : [];
}

/** Every value of the mapping at `path`, none for anything else. */
export function values(value: unknown, ...path: string[]): unknown[] {
  const found = field(value, ...path);
  return isMapping(found) ? Object.values(found) : [];
}

export const text = (value: unknown): string => (typeof value === "string" || typeof value === "number" ? String(value) : "");

export function parse(json: string | undefined): unknown {
  try {
    return JSON.parse(json ?? "");
  } catch {
    return undefined;
  }
}

/**
 * The token `tokenEnv` names. It is refused by that name alone: whatever is
 * wrong with the value, it is not said. `unset` is what a run with an empty
 * variable is told to do.
 */
export function tokenFrom(system: string, tokenEnv: string, opts: { env: NodeJS.ProcessEnv; unset?: string }): string {
  const token = opts.env[tokenEnv]?.trim();
  if (token === undefined || token === "") {
    throw new CiteError(
      `${system}: the environment variable ${tokenEnv} named by "tokenEnv" is not set. ${opts.unset ?? "Set it."}`,
    );
  }
  if (!isHeaderValue(token)) {
    throw new CiteError(`${system}: ${tokenEnv} holds a character a token cannot, such as a line break. Set it again.`);
  }
  return token;
}

/** One request's status and JSON. A failure to get either stops the run, naming the page. */
export async function answerTo(
  label: string,
  url: string,
  opts: Omit<GetOptions, "accept">,
): Promise<{ status: number; ok: boolean; body: unknown }> {
  const res = await get(url, { accept: "application/json", retryLimited: true, ...opts });
  if (res instanceof Error) throw new PageReadError(`${label} could not be read: ${res.message}.`);
  const read = await readCapped(res);
  if (read instanceof Error) throw new PageReadError(`${label} could not be read: ${read.message}.`);
  if (read === undefined) {
    throw new PageReadError(`${label} is too large: the response exceeds the ${String(HTTP_MAX_BYTES)}-byte limit.`);
  }
  return { status: res.status, ok: res.ok, body: parse(read) };
}
