/**
 * Files only `manni cite` reads (proposal 0138).
 *
 * A Word document holds claims, and its citations live in a manifest like any
 * other page's. No other domain has a reader for it, so directory and glob
 * expansion leaves it out for them. This says which files those are, so a
 * manifest entry naming one is not taken for an entry whose page is gone.
 */
import { existsSync } from "node:fs";
import { extname } from "node:path";
import { readerOf, type ToolsConfig } from "./tools.js";

/** Lowercase, with the dot. */
export const CITE_ONLY_EXTENSIONS: readonly string[] = [".docx"];

/** Whether `path` has an extension only `cite` reads. */
export function isCiteOnly(path: string): boolean {
  return CITE_ONLY_EXTENSIONS.includes(extname(path).toLowerCase());
}

/** Whether `path` is a file that is there and only `cite` reads, itself or through a reader in `tools`. */
export function isCiteOnlyFile(path: string, tools: ToolsConfig): boolean {
  return (isCiteOnly(path) || readerOf(tools, path) !== undefined) && existsSync(path);
}
