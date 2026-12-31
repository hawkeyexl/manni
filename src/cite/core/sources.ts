/**
 * Where a `src` may resolve to, and how an encrypted source is written and
 * read.
 *
 * Sources resolve through tracked files only (`git ls-files -z`) when git is
 * available, else through a walk that follows no symlinks. Every candidate is
 * realpath-contained in the root, so a committed symlink or a `..` cannot reach
 * outside it. A page is untrusted input to the CI job that checks it.
 *
 * An encrypted source is the path encrypted with the family key in the
 * `cite-src` context (proposal 0045). Reading one decrypts it to the path and
 * then asks the index exactly as a plain path is asked, so a ciphertext is
 * never a way around the tracked-file rule.
 */
import fg from "fast-glob";
import { lstat, readFile, realpath } from "node:fs/promises";
import { join, sep } from "node:path";
import { decryptValue, encryptValue } from "../../shared/encryption.js";
import { CiteError, PageReadError } from "../errors.js";
import type { GitClient, MissingReason, SourceCache, SourceIndex, SourceRange } from "../types.js";
import { decodeText } from "../readers/index.js";
import { splitLines } from "./hash.js";
import { SRC_PATTERN, formatSrc } from "./range.js";
import { shortSrc } from "./spell.js";

/** The one context cite encrypts in, bound as associated data. */
const CONTEXT = "cite-src";

/** `path` encrypted under `key`: `~` and at least 82 base64url characters. */
export function encryptSourcePath(path: string, key: string): string {
  return encryptValue(path, key, CONTEXT);
}

/**
 * The path an encrypted source holds, or `undefined` when it does not decrypt
 * under `key` in the `cite-src` context, or holds anything but a path a plain
 * `src` could spell. A ciphertext is trusted no further than the page's own
 * paths are.
 */
export function decryptSourcePath(token: string, key: string): string | undefined {
  const opened = decryptValue(token, key, CONTEXT);
  if (!opened.ok || typeof opened.value !== "string") return undefined;
  const path = opened.value;
  // A bare plain path: no line suffix, and no ciphertext inside a ciphertext.
  if (path.includes(":") || path.startsWith("~") || !SRC_PATTERN.test(path)) return undefined;
  return path;
}

export interface BuildIndexOptions {
  /** `git ls-files` when this client reports git available; a walk when it does not, or with no client. */
  gitClient?: GitClient;
}

/** `true` when `real` is `realRoot` itself or lies below it. */
function isUnder(real: string, realRoot: string): boolean {
  return real === realRoot || real.startsWith(realRoot.endsWith(sep) ? realRoot : realRoot + sep);
}

/**
 * The candidate's posix relative path if it is a regular file whose real
 * location lies under the real root; `undefined` to drop it. A symlink is
 * dropped by `lstat` before it is ever followed; a path that walks out, or a
 * file reached through a symlinked directory, is dropped by the realpath check.
 */
async function admit(root: string, realRoot: string, rel: string): Promise<string | undefined> {
  const abs = join(root, rel);
  try {
    const info = await lstat(abs);
    if (!info.isFile()) return undefined;
    const real = await realpath(abs);
    return isUnder(real, realRoot) ? rel : undefined;
  } catch {
    return undefined;
  }
}

async function candidates(root: string, opts: BuildIndexOptions | undefined): Promise<string[]> {
  const client = opts?.gitClient;
  if (client !== undefined && (await client.available())) {
    return client.lsFiles();
  }
  return fg("**/*", {
    cwd: root,
    onlyFiles: true,
    dot: true,
    followSymbolicLinks: false,
    ignore: ["**/.git/**", "**/node_modules/**"],
  });
}

export async function buildSourceIndex(root: string, opts?: BuildIndexOptions): Promise<SourceIndex> {
  const realRoot = await realpath(root);
  const admitted = await Promise.all(
    (await candidates(root, opts)).map((rel) => admit(root, realRoot, rel)),
  );
  const files = Object.freeze(
    [...new Set(admitted.filter((rel): rel is string => rel !== undefined))].sort(),
  );
  const byPath = new Set(files);
  return {
    files: () => files,
    has: (path) => byPath.has(path),
  };
}

function isEnoent(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

/**
 * The source index for a run, with a root that is not there refused as a
 * `CiteError`. Every verb that reads sources builds its index here, so the
 * refusal reads the same on each.
 */
export async function sourceIndexFor(root: string, client: GitClient): Promise<SourceIndex> {
  return indexOr(root, client, `Root directory not found: ${root}. Fix --root, or cite.root in manni.config.yaml.`);
}

/** The same, for the checkout `cite.repos` or `--repo` names `name` (proposal 0100). */
export async function repoIndexFor(name: string, dir: string, client: GitClient): Promise<SourceIndex> {
  return indexOr(
    dir,
    client,
    `Repo directory not found: ${dir} (${name}). Fix --repo ${name}=<dir>, or cite.repos.${name} in manni.config.yaml.`,
  );
}

async function indexOr(dir: string, client: GitClient, notFound: string): Promise<SourceIndex> {
  try {
    return await buildSourceIndex(dir, { gitClient: client });
  } catch (error) {
    if (isEnoent(error)) throw new CiteError(notFound);
    throw error;
  }
}

export type ReadSourceResult =
  | { kind: "ok"; resolvedPath: string; text: string; lines?: readonly string[] }
  | { kind: "missing"; reason: MissingReason };

/**
 * The path a range names, whether or not the file is there. An encrypted
 * source is decrypted under `key` first: with no key that is `no-key`, under
 * another key `undecryptable`. Whether the path is tracked and readable is a
 * separate question, which `readSource` asks next; a path that is gone still
 * has history, and that is what a move search reads.
 */
export function resolveSourcePath(
  range: SourceRange,
  key?: string,
): { path: string } | { reason: Extract<MissingReason, "no-key" | "undecryptable"> } {
  if (!range.encrypted) return { path: range.path };
  if (key === undefined) return { reason: "no-key" };
  const path = decryptSourcePath(range.path, key);
  return path === undefined ? { reason: "undecryptable" } : { path };
}

/**
 * Read an encrypted source without its reader's message, which would name what
 * the entry encrypts. Every other error says nothing the entry does not.
 */
export async function hidingSource<T>(range: SourceRange, read: () => Promise<T>): Promise<T> {
  if (!range.encrypted) return read();
  try {
    return await read();
  } catch (error) {
    if (!(error instanceof PageReadError)) throw error;
    throw new CiteError(`${shortSrc(formatSrc(range))} could not be read. The reader's message is left out, because it names the source.`);
  }
}

/** An empty cache for one run's `readSource` calls. */
export function createSourceCache(): SourceCache {
  return new Map();
}

/**
 * Read the file a range names. An encrypted source is decrypted under `key`
 * first: with no key it is `no-key`, under another key `undecryptable`. Never
 * reads a path the index does not hold.
 */
export async function readSource(
  root: string,
  index: SourceIndex,
  range: SourceRange,
  key?: string,
  cache?: SourceCache,
): Promise<ReadSourceResult> {
  const resolved = resolveSourcePath(range, key);
  if ("reason" in resolved) return { kind: "missing", reason: resolved.reason };
  const resolvedPath = resolved.path;
  if (!index.has(resolvedPath)) return { kind: "missing", reason: "untracked" };
  if (cache === undefined) {
    const text = await hidingSource(range, () => readIndexed(root, index, resolvedPath));
    return text === undefined
      ? { kind: "missing", reason: "unreadable" }
      : { kind: "ok", resolvedPath, text };
  }
  const slot = JSON.stringify([root, resolvedPath]);
  let read = cache.get(slot);
  if (read === undefined) {
    read = readIndexed(root, index, resolvedPath).then((text) =>
      text === undefined ? undefined : { text, lines: splitLines(text) },
    );
    cache.set(slot, read);
  }
  const pending = read;
  const file = await hidingSource(range, () => pending);
  return file === undefined
    ? { kind: "missing", reason: "unreadable" }
    : { kind: "ok", resolvedPath, text: file.text, lines: file.lines };
}

/** A file the index holds, read the way the index reads: from a commit's tree, or from disk. */
export function readIndexed(root: string, index: SourceIndex, path: string): Promise<string | undefined> {
  return index.read === undefined ? readTracked(root, path) : index.read(path);
}

/**
 * One tracked file's text, or undefined when it cannot be read: a permission
 * error, or a path the diff named that is no longer on disk. A move search
 * skips such a candidate rather than failing the run over it.
 */
export async function readTracked(root: string, path: string): Promise<string | undefined> {
  try {
    return decodeText(path, await readFile(join(root, path)));
  } catch {
    return undefined;
  }
}
