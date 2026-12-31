/**
 * How a file's bytes become the text `cite` pins (proposal 0138).
 *
 * Every read goes through here, a page's or a source's, from disk or from a
 * commit. Most files are text already. A Word document is read into one line
 * per block first, so both ends of a citation see the same lines wherever the
 * bytes came from.
 */
import { extname } from "node:path";
import { extractorByName, supportedExtensions } from "../../meta/internal.js";
import type { MetadataExtractor } from "../../meta/index.js";
import { CITE_ONLY_EXTENSIONS, isCiteOnly } from "../../shared/cite-only.js";
import { systemPage } from "../../shared/systems.js";
import { CiteError } from "../errors.js";
import { docxText } from "./docx.js";

/**
 * A Word document as the page parser sees one: text with no metadata. It has
 * no frontmatter and nowhere for manni to write, so its entries always live
 * in a manifest.
 */
export const DOCX: MetadataExtractor = textOnly("docx", [...CITE_ONLY_EXTENSIONS]);

function textOnly(name: string, extensions: string[]): MetadataExtractor {
  return {
    name,
    extensions,
    extract: () => ({
      format: name,
      present: false,
      data: {},
      lineFor: () => undefined,
      colFor: () => undefined,
    }),
  };
}

/**
 * The format of a page manni reads as plain lines of text through a system or
 * a reader's command, named after either. `format` is the reader's name when
 * the caller found one for the file's extension.
 */
export function textFormat(label: string, format: string | undefined): MetadataExtractor | undefined {
  const system = systemPage(label)?.system;
  if (system !== undefined) return textOnly(system, []);
  return format !== undefined && `.${format}` === extname(label).toLowerCase() && pageFormat(format) === undefined
    ? textOnly(format, [])
    : undefined;
}

/** Every extension a page may have. */
export function pageExtensions(): string[] {
  return [...supportedExtensions(), ...CITE_ONLY_EXTENSIONS];
}

/** The page format of that name, or undefined. */
export function pageFormat(name: string): MetadataExtractor | undefined {
  return name === DOCX.name ? DOCX : extractorByName(name);
}

/** Whether `format`, or `path`'s extension without one, is read but never written. */
export function isReadOnly(path: string, format?: string): boolean {
  if (systemPage(path) !== undefined) return true;
  return format === undefined ? isCiteOnly(path) : isLinePerBlock(format);
}

/** A file's text as `cite` reads it, or undefined when its bytes are not what its extension says. */
export function decodeText(path: string, bytes: Buffer, format?: string): string | undefined {
  return isReadOnly(path, format) ? docxText(bytes) : bytes.toString("utf8");
}

/** The same, for a page or a named file, where a file that cannot be read is a refusal. */
export function requireText(label: string, bytes: Buffer, format?: string): string {
  const text = decodeText(label, bytes, format);
  if (text === undefined) throw new CiteError(`${label} is not a Word document manni can read.`);
  return text;
}

/** The refusal for a page that arrives as text and cannot be: stdin has no bytes to unpack. */
export function refuseStdin(format: string | undefined): void {
  if (format === DOCX.name) {
    throw new CiteError("A Word document cannot be read from stdin. Pass its path.");
  }
}

/**
 * Whether every line of this format is a block of its own. Such a page has no
 * blank lines to end a paragraph and no fences to open a quote, so a claim
 * holds exactly the lines its author gave it.
 */
export function isLinePerBlock(format: string): boolean {
  return extractorByName(format) === undefined;
}
