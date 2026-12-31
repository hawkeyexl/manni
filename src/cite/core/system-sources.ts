/**
 * Sources that are not text in a checkout (proposal 0138): a page in another
 * system, cited as `<system>:<id>:<lines>`, and a file a reader's command takes.
 *
 * A system stands in for a checkout, under the name an entry's `source.repo`
 * gives, and a page's id is its path there. So the classifier, the mint and a
 * rotation read it as they read any other source. Its history is its versions.
 */
import { join } from "node:path";
import { splitPageArgument } from "../../shared/pin.js";
import { systemPage } from "../../shared/systems.js";
import { asCiteError } from "../errors.js";
import type { Checkout, GitClient, SourceEnd, SourceRange } from "../types.js";
import { MAX_PAGE_VERSIONS } from "../readers/confluence.js";
import { noGit } from "./git.js";
import { readTracked } from "./sources.js";
import { notThere, type Systems } from "./systems.js";
import { unifiedDiff } from "./write.js";

/** The checkout a system stands in for. */
export function systemCheckout(systems: Systems, name: string): Checkout {
  const label = (id: string): string => `${name}:${id}`;
  // An id is the entry's, or what an encrypted one decrypts to, so it is held
  // to the grammar before a request or a command is given it.
  const known = (id: string): boolean => systemPage(label(id)) !== undefined;
  const read = async (id: string): Promise<string | undefined> => {
    if (!known(id)) return undefined;
    const state = await systems.read(label(id));
    return state.unread === undefined ? state.content : undefined;
  };
  const versions = (id: string): GitClient | undefined => (known(id) ? systems.history(label(id)) : undefined);
  const git: GitClient = {
    ...noGit(),
    available: () => Promise.resolve(systems.keepsVersions(name)),
    pageCommits: (id, cap) =>
      versions(id)?.pageCommits?.(id, cap) ?? Promise.resolve({ commits: [], shallow: false, truncated: false }),
    showFile: (version, id) => versions(id)?.showFile(version, id) ?? Promise.resolve({ missing: "path" }),
    diffSince: async (version, id) => {
      const was = await versions(id)?.showFile(version, id);
      const now = await read(id);
      return was !== undefined && "text" in was && now !== undefined ? unifiedDiff(label(id), was.text, now) : "";
    },
  };
  const token = systems.tokenEnv(name);
  return {
    root: `${name}:`,
    index: { files: () => [], has: known, read },
    git,
    repo: name,
    system: { offline: systems.offline, ...(token === undefined ? {} : { tokenEnv: token }) },
    reader: () => (systems.keepsVersions(name) ? undefined : name),
  };
}

/** The same checkout, with the files a reader's command takes read through it. */
export function withReaders(checkout: Checkout, systems: Systems): Checkout {
  if (systems.extensions().length === 0) return checkout;
  const { root, index, git } = checkout;
  return {
    ...checkout,
    index: {
      files: () => index.files(),
      has: (path) => index.has(path),
      read: async (path) =>
        systems.readerOf(path) === undefined
          ? await (index.read?.(path) ?? readTracked(root, path))
          : (await systems.read(path, join(root, path))).content,
    },
    git: {
      ...git,
      showFile: (commit, path) =>
        systems.readerOf(path) === undefined ? git.showFile(commit, path) : Promise.resolve({ missing: "unreadable" }),
      // Its commits are named, and none can be shown. Fetching more would not help.
      ...(git.pageCommits === undefined
        ? {}
        : {
            pageCommits: async (path, cap) => {
              const found = await git.pageCommits?.(path, cap) ?? { commits: [], shallow: false, truncated: false };
              return systems.readerOf(path) === undefined ? found : { ...found, shallow: false, truncated: false };
            },
          }),
      diffSince: (commit, path) =>
        systems.readerOf(path) === undefined ? git.diffSince(commit, path) : Promise.resolve(""),
      // A search for where text went does not start a converter on every file
      // a commit touched.
      ...(git.changedSince === undefined
        ? {}
        : {
            changedSince: async (commit) =>
              ((await git.changedSince?.(commit)) ?? []).filter((path) => systems.readerOf(path) === undefined),
          }),
    },
    reader: (path) => systems.readerOf(path),
  };
}

/**
 * The source argument that names a page in a configured system, by its name or
 * its address, or undefined for any other. `system:12345` is that page, where
 * `file:12345` is a line, so the configured name decides.
 */
export function systemSource(systems: Systems, src: string): SourceRange | undefined {
  const { page, lines } = asCiteError(() => splitPageArgument(src));
  const whole = lines !== undefined && lines.start === lines.end ? `${page}:${String(lines.start)}` : undefined;
  const isPage = whole !== undefined && systems.has(page) && systemPage(whole) !== undefined;
  const found = systemPage(isPage ? whole : systems.named(page));
  if (found === undefined || !systems.has(found.system)) return undefined;
  return {
    repo: found.system,
    path: found.id,
    encrypted: false,
    ...(isPage || lines === undefined ? {} : { start: lines.start, end: lines.end }),
  };
}

/** A classified source end, with a system's words in place of git's. */
export function asSystemEnd(source: SourceEnd, checkout: Checkout, encrypted: boolean): SourceEnd {
  const { system } = checkout;
  if (system === undefined) return source;
  const { baselineSha, ...rest } = source;
  const end: SourceEnd = { ...rest };
  if (baselineSha !== undefined) end.baselineVersion = baselineSha;
  if (source.historyAvailable === false) end.versionsRead = MAX_PAGE_VERSIONS;
  // The page's name, for a message. An encrypted source is never named.
  const page = encrypted ? "the page" : source.src.replace(/^([^:]+:[^:]+).*$/, "$1");
  if (source.status === "never-true") end.page = page;
  if (source.status === "missing" && (source.missingReason === "unreadable" || source.missingReason === "untracked")) {
    end.missingReason = "not-found";
    end.notThere = notThere(page, system.tokenEnv, checkout.repo);
  }
  return end;
}
