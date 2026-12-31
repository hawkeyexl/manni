/**
 * `manni cite show`: a file as `cite` reads it, with the line numbers `add`
 * takes (proposal 0138). A Word document has no line numbers of its own, so
 * this is where a person gets them. It reads one file and writes nothing.
 */
import { readFile, stat } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { STDIN_LABEL, STDIN_TOKEN } from "../../meta/internal.js";
import { STDIN_REQUIRES_AS } from "../../shared/cli-options.js";
import { CiteError, asCiteError } from "../errors.js";
import { sliceLines, splitLines } from "../core/hash.js";
import { pageExtensions, pageFormat, refuseStdin, requireText } from "../readers/index.js";
import type { ShowOptions, ShowResult } from "../types.js";

async function readShown(path: string, label: string, format: string | undefined): Promise<string> {
  // `stat` first: reading a directory fails with a message that names no path.
  const info = await stat(path).catch(() => undefined);
  if (info === undefined) {
    throw new CiteError(`File not found: "${label}". Check the path. Named paths resolve from the working directory.`);
  }
  if (!info.isFile()) throw new CiteError(`${label} is not a file. Name one file to show.`);
  return requireText(label, await readFile(path), format);
}

export async function runShow(opts: ShowOptions): Promise<ShowResult> {
  const format = opts.as === undefined ? undefined : pageFormat(opts.as)?.name;
  if (opts.as !== undefined && format === undefined) {
    throw new CiteError(`Unknown format "${opts.as}". Supported extensions: ${pageExtensions().join(", ")}.`);
  }
  const cwd = resolve(opts.cwd ?? process.cwd());
  let page: string;
  let text: string;
  if (opts.page === STDIN_TOKEN) {
    if (format === undefined) throw new CiteError(STDIN_REQUIRES_AS);
    refuseStdin(format);
    page = STDIN_LABEL;
    text = opts.stdinContent ?? "";
  } else {
    const path = resolve(cwd, opts.page);
    page = relative(cwd, path).replace(/\\/g, "/");
    text = await readShown(path, page, format);
  }
  const all = splitLines(text);
  const { lines: range } = opts;
  if (range === undefined) return { page, firstLine: 1, lines: all };
  // Refuses a range past the end, naming the page and the line.
  asCiteError(() => sliceLines(all, range, page));
  return { page, firstLine: range.start, lines: all.slice(range.start - 1, range.end) };
}
