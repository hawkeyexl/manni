/**
 * `checkCitations`: the programmatic core a docevals `tool:cite` grader calls
 * for one page. Reads the entries and markers, classifies both ends of each
 * citation, applies the severity table, and returns findings whose messages
 * spell sources exactly as the entry spelled them.
 *
 * The claim end is page-side, so it is judged even under `--no-check-sources`,
 * which a public docs checkout runs. The source end needs the files.
 *
 * `quote: true` is settled here. The claim must still be a fenced block
 * (`anchor-invalid`), and the block is faithful when it reproduces the cited
 * lines as pinned (which survives a move and a missing source) or as they are
 * now (a block someone refreshed ahead of a re-mint). Neither: `quote-drift`.
 */
import { isAbsolute, relative, resolve } from "node:path";
import type {
  CheckPageOptions,
  Checkout,
  CitationFinding,
  CitationResult,
  CiteRule,
  CiteSeverity,
  ClaimEnd,
  GitClient,
  PageCitation,
  PageCitationReport,
  PageCitations,
  PageLines,
  SourceCache,
  SourceEnd,
  SourceIndex,
  SystemPageState,
} from "../types.js";
import { entrySite, findingsFor, misplacedMessageFor, remedyFor, withRemedy } from "./adapt.js";
import { misplacedMarkers, type MisplacedMarker } from "./reanchor.js";
import { spellLines } from "../../shared/pin.js";
import { classifyCitation, MOVE_BUDGET_BYTES } from "./classify.js";
import { blockMatches, claimEnd, claimLineNow, claimLinesNow } from "./claims.js";
import {
  GIT_UNAVAILABLE_HISTORY,
  PAGE_HISTORY_UNAVAILABLE,
  SOURCE_HISTORY_UNAVAILABLE,
  checkoutNotice,
  gitClient,
  noGit,
} from "./git.js";
import { claimHistory, refineClaim } from "./history.js";
import { hashLines, sliceLines, splitLines } from "./hash.js";
import { readPage } from "./page.js";
import { isLinePerBlock } from "../readers/index.js";
import { MAX_PAGE_VERSIONS } from "../readers/confluence.js";
import { noVersionsNotice, notThere } from "./systems.js";
import { systemPage } from "../../shared/systems.js";
import { STDIN_LABEL } from "../../meta/internal.js";
import { parseSrc, sourceRange, spellSource } from "./range.js";
import { buildSourceIndex, hidingSource, readSource } from "./sources.js";
import { asSystemEnd } from "./system-sources.js";
import { guidanceFor, resolveSeverity, ruleId } from "./severity.js";
import { anchoredLines, fenceSpanAt } from "./statements.js";

function byLine(a: CitationFinding, b: CitationFinding): number {
  return (a.line ?? Number.MAX_SAFE_INTEGER) - (b.line ?? Number.MAX_SAFE_INTEGER);
}

/** A page-side finding under the configured table: dropped when `off`, else re-levelled. */
function relevel(
  finding: CitationFinding,
  severity: Readonly<Record<CiteRule, CiteSeverity>>,
): CitationFinding | undefined {
  const level = severity[finding.rule];
  if (level === "off") return undefined;
  return { ...finding, severity: level };
}

interface QuoteInput {
  page: PageCitations;
  lines: string[];
  root: string;
  index: Parameters<typeof readSource>[1];
  key?: string;
  cache?: SourceCache;
  checkSources: boolean;
}

/** The cited lines as they are now, or undefined when they cannot be read. */
async function citedNow(
  input: QuoteInput,
  source: SourceEnd,
  entry: PageCitation,
): Promise<string | undefined> {
  const range = sourceRange(entry.citation.source);
  const read = await readSource(input.root, input.index, range, input.key, input.cache);
  if (read.kind === "missing") return undefined;
  // After a move the bytes live at the new range; compare against those.
  const at = source.status === "moved" && source.newSrc !== undefined ? parseSrc(source.newSrc) : range;
  try {
    return sliceLines(read.lines ?? splitLines(read.text), at);
  } catch {
    return undefined;
  }
}

/** Whether a block reproduces the citation, as pinned or as the source is now. */
function faithful(
  blockText: string,
  pin: string,
  key: string | undefined,
  now: string | undefined,
): boolean {
  return hashLines(splitLines(blockText).join("\n"), key) === pin || (now !== undefined && blockMatches(blockText, now));
}

/**
 * The lines inside a block's fences, joined as the hashing rule joins them.
 * A format with no fences quotes the claim's lines whole.
 */
export function insideOf(lines: readonly string[], block: PageLines, format: string): string {
  if (isLinePerBlock(format)) return lines.slice(block.start - 1, block.end).join("\n");
  return lines.slice(block.start, block.end - 1).join("\n");
}

/**
 * The quote check for one entry: where its block is, whether that is still a
 * fenced block, and whether it still reproduces the source. Findings here are
 * `anchor-invalid` (page-side) and `quote-drift` (needs the source).
 */
async function quoteFindings(
  input: QuoteInput,
  entry: PageCitation,
  result: CitationResult,
): Promise<{ rule: CiteRule; message: string; line?: number }[]> {
  const { citation } = entry;
  // A quote with a pointer is `anchor-invalid` already, page-side (0108).
  if (citation.quote !== true || result.anchor === null || citation.claim?.pointer !== undefined) return [];
  const id = citation.id;
  const named = (text: string): string => (id === undefined ? text : `${id}: ${text}`);
  const { page } = input;

  let block: PageLines | undefined;
  if (result.anchor === "marker" && entry.marker !== undefined) {
    block = anchoredLines(page.content, entry.marker.end, page.format, true);
    if (block === undefined) {
      return [
        {
          rule: "quote-drift",
          message:
            "quote: true, but no fenced block follows the marker. Put the quoted block right after the marker.",
          ...(result.markerLine === undefined ? {} : { line: result.markerLine }),
        },
      ];
    }
  } else {
    const at = result.claim === null ? undefined : claimLinesNow(result.claim);
    if (at === undefined) return [];
    const span = isLinePerBlock(page.format) ? at : fenceSpanAt(page.content, at.start, page.format);
    if (span === undefined || span.end !== at.end) {
      return [
        {
          rule: "anchor-invalid",
          message: named(
            `the quote's claim lines ${at.start === at.end ? String(at.start) : `${String(at.start)}-${String(at.end)}`} are no longer a fenced block. Restore the fences, or re-add the citation over the block.`,
          ),
          line: at.start,
        },
      ];
    }
    block = span;
  }

  if (!input.checkSources || result.source.status === "missing" || result.source.status === "skipped") return [];
  const key = sourceRange(citation.source).encrypted ? input.key : undefined;
  const now = await citedNow(input, result.source, entry);
  const inside = insideOf(input.lines, block, page.format);
  if (faithful(inside, citation.source.integrity, key, now)) return [];
  return [
    {
      rule: "quote-drift",
      message:
        "quote: true, but the fenced block does not reproduce the cited lines. Copy the cited lines into the block again.",
      line: block.start,
    },
  ];
}

/** The marker end of a result: its line, plus its misplacement when it has one. */
function markerEnd(
  entry: PageCitation,
  misplaced: MisplacedMarker | undefined,
): Pick<CitationResult, "marker"> {
  const { marker } = entry;
  if (marker === undefined) return {};
  if (misplaced === undefined) return { marker: { line: marker.line } };
  return {
    marker: {
      line: marker.line,
      misplaced: { unit: spellLines(misplaced.unit), to: misplaced.to },
    },
  };
}

/** How a citation is anchored, and the page line it anchors to. */
function anchorOf(
  entry: PageCitation,
  claim: ClaimEnd | null,
  page: PageCitations,
): Pick<CitationResult, "anchor" | "markerLine" | "anchorLine"> {
  const { citation, marker } = entry;
  // A pointer places the claim as lines do: on the value's line (0108).
  const hasLines = citation.claim?.lines !== undefined || citation.claim?.pointer !== undefined;
  const out: Pick<CitationResult, "anchor" | "markerLine" | "anchorLine"> = { anchor: null };
  if (marker !== undefined) out.markerLine = marker.line;
  // Lines and a marker both is `anchor-invalid`: neither anchor is trusted.
  if (hasLines && marker !== undefined) return out;
  if (hasLines) {
    out.anchor = "claim";
    const at = claim === null ? undefined : claimLineNow(claim);
    if (at !== undefined) out.anchorLine = at;
    return out;
  }
  if (marker !== undefined) {
    out.anchor = "marker";
    const unit = anchoredLines(page.content, marker.end, page.format, citation.quote === true);
    out.anchorLine = unit?.start ?? marker.line;
  }
  return out;
}

export async function checkCitations(
  page: { file: string; content: string; format?: string },
  opts: CheckPageOptions,
): Promise<PageCitationReport> {
  const readOptions: Parameters<typeof readPage>[2] = {};
  if (page.format !== undefined) readOptions.format = page.format;
  if (opts.citations !== undefined) readOptions.citations = opts.citations;
  if (opts.owned !== undefined) readOptions.owned = opts.owned;
  const read = readPage(page.file, page.content, readOptions);
  const severity = resolveSeverity(opts.severity);
  const client = opts.gitClient ?? gitClient(opts.root);
  // The page's history lives in the page's own repository, which is not the
  // sources' when `--root` sent those to another checkout.
  const { system } = opts;
  const pageGit =
    (system === undefined ? undefined : (system.history ?? noGit())) ??
    opts.pageGitClient ??
    (opts.pageRoot === undefined || opts.pageRoot === opts.root
      ? client
      : gitClient(opts.pageRoot));
  const checkSources = opts.checkSources !== false;
  /** No annotation can land on such a page, so its findings sit on what they are about. */
  const elsewhere = systemPage(read.file) !== undefined;
  const lines = splitLines(read.content);

  const results: CitationResult[] = [];
  const findings: CitationFinding[] = [];
  const notices: string[] = [];
  for (const finding of read.findings) {
    const kept = relevel(finding, severity);
    if (kept !== undefined) findings.push(kept);
  }

  const index = checkSources
    ? (opts.sourceIndex ?? (await buildSourceIndex(opts.root, { gitClient: client })))
    : undefined;
  // The root is the checkout an entry with no `source.repo` resolves in; a
  // repo entry resolves in the one its name opens, and nowhere else (0100).
  const rootCheckout: Checkout | undefined =
    index === undefined ? undefined : ((await opts.checkouts?.(undefined)) ?? { root: opts.root, index, git: client });
  const checkoutOf = async (repo: string | undefined): Promise<Checkout | undefined> =>
    repo === undefined ? rootCheckout : opts.checkouts?.(repo);
  const classifyOpts =
    index === undefined
      ? undefined
      : ({
          ...(opts.key === undefined ? {} : { key: opts.key }),
          ...(opts.sourceCache === undefined ? {} : { cache: opts.sourceCache }),
        } satisfies Omit<Parameters<typeof classifyCitation>[1], keyof Checkout>);
  /** The checkout each entry resolved in, by repo, for the notices below. */
  const used = new Map<string | undefined, Checkout>();
  /** The readers whose sources changed, which have no earlier version to compare. */
  const readers = new Set<string>();

  // A quote is judged page-side even with the sources off, so this stands
  // whether or not there is an index; `quoteFindings` reads a source only
  // when `checkSources` says it may.
  const quoteInput: QuoteInput = {
    page: read,
    lines,
    root: opts.root,
    index: index ?? emptyIndex,
    checkSources,
    ...(opts.key === undefined ? {} : { key: opts.key }),
    ...(opts.sourceCache === undefined ? {} : { cache: opts.sourceCache }),
  };

  // Every marker line that splits a paragraph, read once for the page: its
  // entry's claim is judged against it, and each one is its own finding.
  const misplaced = misplacedMarkers(read, lines);
  const misplacedAt = new Map(misplaced.map((found) => [found.line, found]));

  for (const entry of read.citations) {
    const split = entry.marker === undefined ? undefined : misplacedAt.get(entry.marker.line);
    const now = { page: read, entry, claim: claimEnd(read, entry, lines, split, opts.key), lines };
    const key = opts.key === undefined ? {} : { key: opts.key };
    const claim =
      system === undefined
        ? await withClaimHistory(now, {
            path: read.file,
            git: pageGit,
            ...(opts.pageCommitCap === undefined ? {} : { cap: opts.pageCommitCap }),
            ...(opts.owned === undefined ? {} : { manifest: opts.owned.file }),
            ...key,
          })
        : system.unread !== undefined
          ? unreadClaim(entry, read.file, system)
          : versioned(await withClaimHistory(now, { path: read.file, git: pageGit, cap: MAX_PAGE_VERSIONS, versions: true, ...key }));
    const repo = entry.citation.source.repo;
    const checkout = classifyOpts === undefined ? undefined : await checkoutOf(repo);
    if (checkout !== undefined) used.set(repo, checkout);
    let source: SourceEnd;
    if (classifyOpts === undefined) source = skippedSource(entry);
    else if (checkout === undefined) source = unknownRepo(entry);
    else if (checkout.system?.offline === true) source = skippedSource(entry);
    else {
      const { root, index: files, git } = checkout;
      const range = sourceRange(entry.citation.source);
      const end = await hidingSource(range, () => classifyCitation(entry, { ...classifyOpts, root, index: files, git }));
      source = asSystemEnd(end, checkout, range.encrypted);
      // A diff's header names the file, and an encrypted source is never named.
      // One with no hunk, as git gives a binary file, is nothing but that header.
      if (range.encrypted && source.diff !== undefined) {
        const hunk = source.diff.search(/^@@ /m);
        source.diff = hunk < 0 ? "" : source.diff.slice(hunk);
      }
      const reader = end.status === "changed" ? checkout.reader?.(end.resolvedPath ?? "") : undefined;
      if (reader !== undefined) readers.add(reader);
    }
    if (repo !== undefined) source.repo = repo;
    const result: CitationResult = {
      citation: entry.citation,
      origin: entry.origin,
      ...anchorOf(entry, claim, read),
      ...markerEnd(entry, split),
      claim,
      source,
    };
    results.push(result);

    const quoteFrom =
      checkout === undefined ? quoteInput : { ...quoteInput, root: checkout.root, index: checkout.index };
    const quoted = system?.unread === undefined ? await quoteFindings(quoteFrom, entry, result) : [];
    for (const found of quoted) {
      const level = severity[found.rule];
      if (level === "off") continue;
      const finding: CitationFinding = {
        rule: found.rule,
        ruleId: ruleId(found.rule),
        severity: level,
        message: found.message,
        src: source.src,
        index: entry.origin.index,
      };
      if (elsewhere) Object.assign(finding, entrySite(result));
      else if (found.line !== undefined) finding.line = found.line;
      if (entry.citation.id !== undefined) finding.id = entry.citation.id;
      findings.push(finding);
    }
  }

  // One finding per misplaced marker, so a run of three is three. A marker
  // that names no entry is left to its `marker-orphan`: fixing the orphan
  // settles it, and once the entry exists the next check reports the
  // misplacement with its id.
  const misplacedLevel = severity["marker-misplaced"];
  if (misplacedLevel !== "off") {
    for (const found of misplaced) {
      const entry = found.entry;
      if (entry === undefined) continue;
      const finding: CitationFinding = {
        rule: "marker-misplaced",
        ruleId: ruleId("marker-misplaced"),
        severity: misplacedLevel,
        message: withRemedy(
          misplacedMessageFor(entry.citation.id, {
            line: found.line,
            unit: spellLines(found.unit),
            place: found.place,
            block: found.block,
          }),
          remedyFor("marker-misplaced", undefined),
        ),
        line: found.line,
        index: entry.origin.index,
        src: spellSource(entry.citation.source),
      };
      if (entry.citation.id !== undefined) finding.id = entry.citation.id;
      findings.push(finding);
    }
  }

  const siteOf = (result: CitationResult): Pick<CitationFinding, "line" | "file"> | undefined =>
    sourceSiteOf(result, opts.root, opts.pageRoot ?? opts.root);
  findings.push(...findingsFor(results, severity, elsewhere ? siteOf : undefined));
  // Every finding names its rule, what it means and its section of the fix page.
  // A pointer claim's finding says what its rule means for a metadata value.
  for (const finding of findings) finding.guidance ??= guidanceFor(finding.rule);

  // History is read for a citation with a commit, for every source whose pin
  // no longer holds where it was recorded, commit or not (0097), and for every
  // claim that no longer holds. So a page holding any of them, with no git to
  // read it through, says why its verdicts are plainer. With the sources off
  // nothing is classified, but a claim end still is, and it still wants the
  // page's past.
  //
  // Each checkout says so for itself, prefixed with its repo, so a run hears
  // once per checkout that lacks git; the root's stays bare (0100).
  const wantsSourceHistory = checkSources
    ? new Set(
        results
          .filter((r) => r.citation.source["commit-sha"] !== undefined || r.source.status !== "current")
          .map((r) => r.citation.source.repo),
      )
    : new Set<string | undefined>();
  let rootSaid = false;
  for (const repo of wantsSourceHistory) {
    const checkout = used.get(repo);
    if (checkout === undefined || checkout.system !== undefined || (await checkout.git.available())) continue;
    notices.push(checkoutNotice(repo, GIT_UNAVAILABLE_HISTORY));
    if (repo === undefined) rootSaid = true;
  }
  const wantsClaimHistory = results.some((r) => r.claim?.status === "changed");
  if (system?.reader !== undefined) {
    if (wantsClaimHistory) readers.add(system.reader);
  } else if (!rootSaid && wantsClaimHistory && !(await pageGit.available())) {
    notices.push(GIT_UNAVAILABLE_HISTORY);
  }
  for (const reader of readers) notices.push(noVersionsNotice(reader));
  // A claim whose walk ran out of commits: the rest of the history would have
  // told a layout change from an edit.
  if (system === undefined && results.some((r) => r.claim?.historyAvailable === false)) {
    notices.push(PAGE_HISTORY_UNAVAILABLE);
  }

  // A source whose walk ran out of commits: the rest of the history would
  // have told a pin that never held from one that changed (0097).
  const cutShort = new Set(
    results.filter((r) => r.source.historyAvailable === false && r.source.versionsRead === undefined).map((r) => r.citation.source.repo),
  );
  for (const repo of cutShort) notices.push(checkoutNotice(repo, SOURCE_HISTORY_UNAVAILABLE));
  // Two forms, because "the file" is the wrong noun for a scan across the
  // files a commit touched. A run raises each at most once, and both when it
  // hit both.
  const budget = String(MOVE_BUDGET_BYTES / (1024 * 1024));
  if (results.some((r) => r.source.truncatedSearch === true && r.source.truncatedAcross !== true)) {
    notices.push(
      `a move search hit its ${budget} MiB budget before covering the file; a citation may read changed rather than moved`,
    );
  }
  if (results.some((r) => r.source.truncatedAcross === true)) {
    notices.push(
      `a move search hit its ${budget} MiB budget before covering the files changed since the pin's commit; a citation may read changed or missing rather than moved`,
    );
  }

  return {
    file: read.file,
    format: read.format,
    ...(system?.title === undefined ? {} : { title: system.title }),
    ...(system?.url === undefined ? {} : { url: system.url }),
    ...(system?.version === undefined ? {} : { version: system.version }),
    citations: results,
    findings: findings.sort(byLine),
    notices,
  };
}

/**
 * The claim end read against the page's history, for a claim that no longer
 * holds. Every other status is what it was: the walk runs only where a
 * verdict is in doubt, so a clean corpus costs no git at all.
 */
async function withClaimHistory(
  now: {
    page: PageCitations;
    entry: PageCitation;
    claim: ClaimEnd | null;
    lines: readonly string[];
  },
  read: { path: string; git: GitClient; cap?: number; manifest?: string; key?: string; versions?: boolean },
): Promise<ClaimEnd | null> {
  const { claim } = now;
  if (claim === null || claim.status !== "changed") return claim;
  // A page read from stdin has no path in the repository, so it has no history.
  if (read.path === STDIN_LABEL) return claim;
  const input = { page: now.page, entry: now.entry, claim, ...read };
  const history = await claimHistory(input);
  return refineClaim({ ...input, lines: now.lines, history });
}

/** The claim end of a page that was not read: `skipped` offline, `missing` when its system has no such page. */
function unreadClaim(entry: PageCitation, label: string, system: SystemPageState): ClaimEnd | null {
  const { claim } = entry.citation;
  if (claim === undefined) return null;
  const lines = claim.lines === undefined ? undefined : String(claim.lines);
  return {
    ...(lines === undefined ? {} : { lines, fileLines: lines }),
    ...(system.unread === "offline"
      ? { status: "skipped" as const }
      : { status: "missing" as const, missingReason: "not-found" as const, notThere: notThere(label, system.tokenEnv) }),
  };
}

/** A claim end whose baseline is a version of the page rather than a commit. */
function versioned(claim: ClaimEnd | null): ClaimEnd | null {
  if (claim?.historyAvailable === false) return { ...claim, versionsRead: MAX_PAGE_VERSIONS };
  if (claim?.commitSha === undefined) return claim;
  const { commitSha, ...rest } = claim;
  return { ...rest, baselineVersion: commitSha };
}

/**
 * The cited line itself, when a reporter can annotate it: a plain source that
 * is there, inside the tree the labels are relative to. An encrypted source is
 * never named, so it has none.
 */
function sourceSiteOf(
  result: CitationResult,
  root: string,
  base: string,
): Pick<CitationFinding, "line" | "file"> | undefined {
  const { source } = result;
  if (source.status === "missing" || source.repo !== undefined) return undefined;
  const range = parseSrc(source.newSrc ?? source.src);
  if (range.encrypted) return undefined;
  const file = relative(base, resolve(root, range.path)).replace(/\\/g, "/");
  if (file.startsWith("../") || isAbsolute(file)) return undefined;
  return { file, line: range.start ?? 1 };
}

/** An entry whose `source.repo` nothing declares: `missing`, and never read (0100). */
function unknownRepo(entry: PageCitation): SourceEnd {
  const { source } = entry.citation;
  const out: SourceEnd = { src: spellSource(source), status: "missing", missingReason: "unknown-repo" };
  if (source["commit-sha"] !== undefined) out.commitSha = source["commit-sha"];
  return out;
}

/** With `--no-check-sources` no file is read, so every source end is `skipped`. */
function skippedSource(entry: PageCitation): SourceEnd {
  const { source } = entry.citation;
  const out: SourceEnd = { src: spellSource(source), status: "skipped" };
  if (source["commit-sha"] !== undefined) out.commitSha = source["commit-sha"];
  return out;
}

/** Stands in where a quote is judged page-side only; nothing is ever read from it. */
const emptyIndex: SourceIndex = { files: () => [], has: () => false };
