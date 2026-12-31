/**
 * How a file's bytes become the text `cite` pins (proposal 0138).
 *
 * Every read goes through here, a page's or a source's, from disk or from a
 * commit. Most files are text already. A Word document is read into one line
 * per block first, so both ends of a citation see the same lines wherever the
 * bytes came from.
 */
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

/** The same for a page another system holds. Its format is named after the system. */
const SYSTEM_FORMATS: readonly MetadataExtractor[] = [textOnly("confluence", [])];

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

/** The format of a page another system holds, by the page's name or the format's. */
export function systemFormat(label: string): MetadataExtractor | undefined {
  const name = systemPage(label)?.system ?? label;
  return SYSTEM_FORMATS.find((format) => format.name === name);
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
  return format === DOCX.name || systemFormat(format) !== undefined;
}
