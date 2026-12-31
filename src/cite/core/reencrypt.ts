/**
 * `reencryptCitations`: re-encrypt one page's encrypted citations under a new
 * key, for `manni key rotate` (proposal 0045). It reads sources and never
 * writes: the caller gets the rewritten page back, and writes it only once
 * every page in the run could be re-encrypted.
 *
 * A citation counts as done only when its `source.file` decrypts under the
 * new key *and* its pin holds under the new key. Either alone is a half
 * rotation, and a rerun has to finish it rather than declare it done. Meta's
 * walker cannot leave one today, because it skips the whole `citations` key
 * and cite encrypts in its own `cite-src` context; an interrupted run, a hand
 * edit, or a second writer of the same manifest can.
 *
 * The path must be tracked, and the pin must hold under the old key, over the
 * lines as they are today or, with git, as they were at the baseline the
 * classifier derives from the source's history (proposal 0097). Then `file` becomes the
 * path's ciphertext under the new key, its lines kept, and `integrity` the
 * keyed pin under it, so a `changed` citation stays exactly as changed. A pin
 * that holds nowhere is skipped, with `update --accept` named as the repair.
 * No message names a path.
 */
import type {
  CheckoutResolver,
  Citation,
  CitationInput,
  CitationOrigin,
  GitClient,
  PageCitation,
  PageCitations,
  ReencryptCitationsResult,
  ReencryptedCitation,
  SourceIndex,
  SourceRange,
} from "../types.js";
import { sourceBaseline } from "./classify.js";
import { gitClient } from "./git.js";
import { claimEnd } from "./claims.js";
import { hashLines, isKeyedPin, sliceLines, splitLines } from "./hash.js";
import { claimHistory, heldClaim } from "./history.js";
import { readPage } from "./page.js";
import { formatSrc, sourceRange, spellSource } from "./range.js";
import { buildSourceIndex, decryptSourcePath, encryptSourcePath, hidingSource, readSource } from "./sources.js";
import { spliceEntryField } from "./write.js";

const UNDECRYPTABLE = "does not decrypt under the current key";
const MISSING = "missing (no tracked file matches)";
const CHANGED = "changed; run `manni cite update --accept` before rotating";
const undeclared = (repo: string): string => `missing (no repo named ${repo} is declared)`;

type Where = Pick<ReencryptedCitation, "id" | "index" | "line">;

/** The fields a report row carries to name the entry: its id, or where it sits. */
function whereOf(citation: Citation, origin: CitationOrigin): Where {
  const where: Where = { index: origin.index };
  if (citation.id !== undefined) where.id = citation.id;
  if (origin.line !== undefined) where.line = origin.line;
  return where;
}

interface Context {
  root: string;
  index: SourceIndex;
  git: GitClient;
}

/**
 * The lines the pin was taken over, joined: today's when the pin holds there
 * under `key`, else the lines at the derived baseline when git finds one;
 * else why neither.
 */
async function pinnedLines(
  ctx: Context,
  citation: Citation,
  range: SourceRange,
  path: string,
  key: string,
): Promise<{ joined: string } | { skip: string }> {
  const source = await readSource(ctx.root, ctx.index, { ...range, path, encrypted: false });
  if (source.kind === "missing") return { skip: MISSING };
  const pin = citation.source.integrity;
  let joined: string | undefined;
  try {
    joined = sliceLines(splitLines(source.text), range);
  } catch {
    // The range runs past the end of the file as it is now.
    joined = undefined;
  }
  if (joined !== undefined && hashLines(joined, key) === pin) return { joined };

  // The baseline the classifier derives (0097): the recorded commit when it
  // holds, else the newest commit in the source's history that does.
  if (await ctx.git.available()) {
    const recorded = citation.source["commit-sha"];
    const { history } = await sourceBaseline(ctx.git, recorded, path, range, pin, key, undefined);
    if (history.kind === "original") return { joined: history.lines.join("\n") };
  }
  return { skip: CHANGED };
}

/** What one citation needs: nothing, a new pair of values, or a reason it cannot be done. */
type Verdict =
  | { kind: "done" }
  | { kind: "skip"; message: string }
  | { kind: "write"; file: string; integrity: string; to: string };

/** Options every re-encryption takes, whichever channel the entry lives in. */
export interface ReencryptOptions {
  root: string;
  fromKey: string;
  toKey: string;
  /** History and the source index are read through it; defaults to one over the root. */
  gitClient?: GitClient;
  sourceIndex?: SourceIndex;
  /**
   * The checkouts an entry's `source.repo` may name (proposal 0100). Given,
   * it answers for the root too. Absent, an entry with no repo resolves under
   * `root` and every repo is undeclared.
   */
  checkouts?: CheckoutResolver;
  /**
   * The page's own repository, where a claim that no longer holds is looked
   * for in history. Absent, only the page as it is now is read.
   */
  pageGitClient?: GitClient;
}

/** Whether a citation has anything under the key: its source, or its claim's hash. */
export function holdsEncrypted(citation: Citation): boolean {
  return sourceRange(citation.source).encrypted || isKeyedPin(citation.claim?.integrity ?? "");
}

/**
 * The claim's half (proposal 0138). Its text is read from the page, or from
 * the version that last held the hash, and hashed again under the new key, so
 * a claim that was changed stays exactly as changed. A hash that holds nowhere
 * under the current key is skipped, as a source's is.
 */
async function claimVerdict(
  page: PageCitations,
  entry: PageCitation,
  opts: Pick<ReencryptOptions, "fromKey" | "toKey" | "pageGitClient">,
): Promise<{ kind: "done" } | { kind: "skip"; message: string } | { kind: "write"; integrity: string }> {
  const pin = entry.citation.claim?.integrity;
  if (pin === undefined || !isKeyedPin(pin)) return { kind: "done" };
  if (heldClaim(page, entry, opts.toKey) !== undefined) return { kind: "done" };
  let text = heldClaim(page, entry, opts.fromKey);
  const git = opts.pageGitClient;
  if (text === undefined && git !== undefined) {
    const claim = claimEnd(page, entry, splitLines(page.content), undefined, opts.fromKey);
    if (claim !== null) {
      const history = await claimHistory({ page, entry, claim, path: page.file, git, key: opts.fromKey });
      if (history.kind === "baseline") text = history.lines;
    }
  }
  if (text === undefined) return { kind: "skip", message: CHANGED };
  return { kind: "write", integrity: hashLines(text.join("\n"), opts.toKey) };
}

/**
 * One citation's verdict: whether it is already under the new key, what its
 * `source.file` and `source.integrity` become, or why neither. The rule is
 * the same wherever the entry is kept, so the page splicer and the manifest
 * writer both go through here.
 */
async function verdictFor(
  ctx: Context,
  citation: Citation,
  opts: Pick<ReencryptOptions, "fromKey" | "toKey">,
): Promise<Verdict> {
  const range = sourceRange(citation.source);
  const underNew = decryptSourcePath(range.path, opts.toKey);
  // Done only when both halves are under the new key; a file that is and a
  // pin that is not is the half rotation this finishes.
  if (underNew !== undefined) {
    const held = await hidingSource(range, () => pinnedLines(ctx, citation, range, underNew, opts.toKey));
    if ("joined" in held) return { kind: "done" };
  }
  const path = underNew ?? decryptSourcePath(range.path, opts.fromKey);
  if (path === undefined) return { kind: "skip", message: UNDECRYPTABLE };
  const lines = await hidingSource(range, () => pinnedLines(ctx, citation, range, path, opts.fromKey));
  if ("skip" in lines) return { kind: "skip", message: lines.skip };
  const file = underNew === undefined ? encryptSourcePath(path, opts.toKey) : range.path;
  return {
    kind: "write",
    file,
    integrity: hashLines(lines.joined, opts.toKey),
    to: formatSrc({ ...range, path: file }),
  };
}

/** The git client and source index a run shares, built once per page at most. */
async function contextFor(opts: ReencryptOptions): Promise<Context> {
  const git = opts.gitClient ?? gitClient(opts.root);
  const index = opts.sourceIndex ?? (await buildSourceIndex(opts.root, { gitClient: git }));
  return { root: opts.root, index, git };
}

/** The context each citation is judged in, by its `source.repo`; `undefined` for an undeclared repo. */
function contextsFor(opts: ReencryptOptions): CheckoutResolver {
  if (opts.checkouts !== undefined) return opts.checkouts;
  let root: Promise<Context> | undefined;
  return (repo) => (repo === undefined ? (root ??= contextFor(opts)) : Promise.resolve(undefined));
}

/** One citation's verdict in the checkout it names. */
async function verdictIn(
  contexts: CheckoutResolver,
  citation: Citation,
  opts: Pick<ReencryptOptions, "fromKey" | "toKey">,
): Promise<Verdict> {
  const repo = citation.source.repo;
  const ctx = await contexts(repo);
  if (ctx === undefined) return { kind: "skip", message: undeclared(repo ?? "") };
  return verdictFor(ctx, citation, opts);
}

export async function reencryptCitations(
  page: { file: string; content: string; format?: string },
  opts: ReencryptOptions,
): Promise<ReencryptCitationsResult> {
  const read = readPage(page.file, page.content, page.format === undefined ? undefined : { format: page.format });
  const result: ReencryptCitationsResult = { content: page.content, rewritten: [], skipped: [] };
  const encrypted = read.citations.filter(({ citation }) => holdsEncrypted(citation));
  // A page with nothing encrypted costs no index and no git.
  if (encrypted.length === 0) return result;

  const contexts = contextsFor(opts);
  let after = page.content;
  for (const entry of encrypted) {
    const { citation, origin } = entry;
    const range = sourceRange(citation.source);
    const where = whereOf(citation, origin);
    const claim = await claimVerdict(read, entry, opts);
    if (claim.kind === "skip") result.skipped.push({ ...where, message: claim.message });
    if (claim.kind === "write") {
      after = spliceEntryField(after, read.format, origin.index, ["claim", "integrity"], claim.integrity);
      result.rewritten.push({ ...where, end: "claim", from: citation.claim?.integrity ?? "", to: claim.integrity });
    }
    if (!range.encrypted) continue;
    const verdict = await verdictIn(contexts, citation, opts);
    if (verdict.kind === "done") continue;
    if (verdict.kind === "skip") {
      result.skipped.push({ ...where, message: verdict.message });
      continue;
    }
    if (verdict.file !== range.path) {
      after = spliceEntryField(after, read.format, origin.index, ["source", "file"], verdict.file);
    }
    after = spliceEntryField(
      after,
      read.format,
      origin.index,
      ["source", "integrity"],
      verdict.integrity,
    );
    result.rewritten.push({ ...where, from: spellSource(citation.source), to: verdict.to });
  }
  result.content = after;
  return result;
}

/** What `reencryptCitationEntries` did to one page's manifest entries. */
export interface ReencryptEntriesResult {
  /** The entries as they should now be written, a copy of what came in. */
  entries: unknown[];
  /** Whether any of them changed. */
  changed: boolean;
  rewritten: ReencryptedCitation[];
  skipped: { id?: string; index?: number; line?: number; message: string }[];
}

/**
 * The same rotation, for a page whose citations live in a manifest.
 *
 * The entries come from meta's merge, so they are plain values; each one is
 * validated as `readPage` validates a frontmatter entry, and an encrypted
 * source's `file` and `integrity` are rewritten in place. The caller writes
 * the whole list back with one splice, once every page of the run could be
 * re-encrypted.
 */
export async function reencryptCitationEntries(
  page: { file: string; content: string; format?: string; citations: readonly CitationInput[] },
  opts: ReencryptOptions,
): Promise<ReencryptEntriesResult> {
  const entries: unknown[] = JSON.parse(
    JSON.stringify(page.citations.map((input) => input.entry)),
  ) as unknown[];
  const out: ReencryptEntriesResult = { entries, changed: false, rewritten: [], skipped: [] };

  const read = readPage(page.file, page.content, {
    ...(page.format === undefined ? {} : { format: page.format }),
    citations: page.citations,
  });
  const encrypted = read.citations.filter(({ citation }) => holdsEncrypted(citation));
  if (encrypted.length === 0) return out;

  const contexts = contextsFor(opts);
  /** One end of the entry as it will be written, or undefined when it is no mapping. */
  const endOf = (index: number, name: "claim" | "source"): Record<string, unknown> | undefined => {
    const entry: unknown = entries[index];
    if (typeof entry !== "object" || entry === null || Array.isArray(entry)) return undefined;
    const end = (entry as Record<string, unknown>)[name];
    return typeof end === "object" && end !== null && !Array.isArray(end) ? (end as Record<string, unknown>) : undefined;
  };
  for (const held of encrypted) {
    const { citation, origin } = held;
    const where = whereOf(citation, origin);
    const claim = await claimVerdict(read, held, opts);
    if (claim.kind === "skip") out.skipped.push({ ...where, message: claim.message });
    const claimFields = claim.kind === "write" ? endOf(origin.index, "claim") : undefined;
    if (claim.kind === "write" && claimFields !== undefined) {
      claimFields.integrity = claim.integrity;
      out.changed = true;
      out.rewritten.push({ ...where, end: "claim", from: citation.claim?.integrity ?? "", to: claim.integrity });
    }
    if (!sourceRange(citation.source).encrypted) continue;
    const verdict = await verdictIn(contexts, citation, opts);
    if (verdict.kind === "done") continue;
    if (verdict.kind === "skip") {
      out.skipped.push({ ...where, message: verdict.message });
      continue;
    }
    const fields = endOf(origin.index, "source");
    if (fields === undefined) {
      out.skipped.push({ ...where, message: UNDECRYPTABLE });
      continue;
    }
    fields.file = verdict.file;
    fields.integrity = verdict.integrity;
    out.changed = true;
    out.rewritten.push({ ...where, from: spellSource(citation.source), to: verdict.to });
  }
  return out;
}
