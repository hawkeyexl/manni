/**
 * `manni cite add`: mint one citation and write it to a page.
 *
 * The page lines are the claim: `add docs/limits.md:9 lib/limits.ts:2` pins
 * line 9 of the page to line 2 of the source. Lines reach the command as an
 * editor numbers them and are stored body-relative, so editing the
 * frontmatter never moves them. `--marker` writes a `cite <id>` comment above
 * those lines instead, and pins the text it anchors; `--quote` says the lines
 * are a fenced block that reproduces the source. No lines at all is a bare
 * pin: this page rests on these lines, say so when they change. A marker
 * written ahead of its entry is adopted, with or without the flag: the entry
 * pins the text it anchors, and the body does not change.
 *
 * Every refusal is a `CiteError` (exit 2) with the page and the source
 * spelled as the caller spelled them, and nothing is written. Among them are
 * the pins the command can already see are wrong: a duplicate of an entry the
 * page has, and a claim whose lines hold no text at all.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { relative, resolve } from "node:path";
import { locateFrontmatter, writeFileAtomic } from "../../meta/index.js";
import { STDIN_LABEL, STDIN_TOKEN } from "../../meta/internal.js";
import { ensureEncryptionKey } from "../../shared/prompt.js";
import { isEncryptedValue } from "../../shared/encryption.js";
import {
  blockMatches,
  otherClaimSpans,
  pinOfLines,
  spellElsewhere,
  toBodyLines,
  toFileLines,
} from "../core/claims.js";
import { resolveCiteRun } from "../core/config.js";
import { GIT_UNAVAILABLE_COMMIT, checkoutNotice, gitClient } from "../core/git.js";
import { sliceLines, splitLines } from "../core/hash.js";
import { mintSource } from "../core/mint.js";
import { systemSource } from "../core/system-sources.js";
import { insideOf } from "../core/check-page.js";
import { bodyLineOf, isStrategyRecord, pickExtractor, readPage } from "../core/page.js";
import { isLinePerBlock, isReadOnly, refuseStdin, requireText } from "../readers/index.js";
import { isPointer, pointerAtLine, underCitations, valueAt } from "../core/pointer.js";
import { valuePin } from "../../shared/pin.js";
import {
  formatSrc,
  lineSpec,
  parseLines,
  parseSrc,
  spellLines,
  spellSource,
  tooWide,
} from "../core/range.js";
import { misplacedMarkers } from "../core/reanchor.js";
import { shiftedEntries, withClaimLines, type Shifted } from "../core/shift.js";
import { readSource, resolveSourcePath, sourceIndexFor } from "../core/sources.js";
import { listOf, shortSrc, spellAt } from "../core/spell.js";
import { ManifestSet } from "../core/manifest.js";
import { sidecarsFor, type PageSidecar } from "../core/sidecar.js";
import {
  ANY_FENCE,
  MAX_IDS_PER_MARKER,
  anchoredLines,
  fenceSpanAt,
  formatStatement,
  isMarkerLine,
  markerIndent,
  offsetOfLine,
  respellStatement,
  unitHolding,
} from "../core/statements.js";
import {
  appendFrontmatterCitation,
  entryObject,
  insertStatementBefore,
  spliceEntryField,
  unifiedDiff,
} from "../core/write.js";
import { systemPage } from "../../shared/systems.js";
import { requireSystemPage } from "../core/systems.js";
import { CiteError } from "../errors.js";
import { checkoutResolver } from "./check.js";
import type {
  AddOptions,
  AddResult,
  Citation,
  CitationClaim,
  Checkout,
  CheckoutResolver,
  InlineStatement,
  PageCitation,
  PageCitations,
  PageLines,
  SourceRange,
} from "../types.js";
import { STDIN_REQUIRES_AS } from "../../shared/cli-options.js";

/** The schema's id grammar, checked before anything is written. */
const ID = /^[a-z0-9][a-z0-9-]*$/;

const toPosix = (path: string): string => path.replace(/\\/g, "/");

function isEnoent(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

async function readPageFile(path: string, label: string, as: string | undefined): Promise<string> {
  let bytes: Buffer;
  try {
    bytes = await readFile(path);
  } catch (error) {
    if (isEnoent(error)) throw new CiteError(`File not found: "${label}". Check the path. Named paths resolve from the working directory.`);
    throw error;
  }
  return requireText(label, bytes, as);
}

/** Whether a page's own metadata makes it a strategy record. A page no extractor reads is not one. */
function recordContent(label: string, content: string, as: string | undefined): boolean {
  try {
    return isStrategyRecord(pickExtractor(label, as).extract(content, label).data);
  } catch {
    return false;
  }
}

/**
 * The refusal for a pointer that cannot be a claim, `at` being the page and
 * the pointer as the caller spelled them, and `held` the value it names in
 * the page's metadata. Undefined when that value can be pinned.
 */
function pointerRefusal(held: { value: unknown } | undefined, pointer: string, at: string): string | undefined {
  if (!isPointer(pointer)) return `Invalid pointer "${pointer}": write ~ as ~0 and / as ~1.`;
  if (underCitations(pointer)) return `${at} is a citation, not a claim.`;
  if (held === undefined) return `${at} names no value in the page's metadata.`;
  if (isEncryptedValue(held.value)) {
    return `${at} holds an encrypted value. A claim's pin is public, so cite a plain value.`;
  }
  const value = held.value;
  const empty =
    (Array.isArray(value) && value.length === 0) ||
    (typeof value === "object" && value !== null && !Array.isArray(value) && Object.keys(value).length === 0);
  return empty ? `${at} is empty.` : undefined;
}

/** The cited lines, joined as the hashing rule joins them. */
async function citedText(
  checkout: Checkout,
  range: SourceRange,
  key: string | undefined,
): Promise<string> {
  const source = await readSource(checkout.root, checkout.index, range, key);
  // Minting already read this range, so a miss here is a race with the disk.
  if (source.kind === "missing") {
    throw new CiteError(`Source not readable: ${range.path} could not be read.`);
  }
  return sliceLines(splitLines(source.text), range, range.path);
}

/** How a refusal names an entry: its id, or the pointer a report would use. */
function entryName(entry: PageCitation): string {
  return entry.citation.id ?? `/citations/${String(entry.origin.index)}`;
}

/**
 * The entry that already pins these very page lines to this very source, in
 * the frontmatter or in the manifest that owns the page's citations. A bare
 * pin matches another bare pin over the same source.
 *
 * The source is compared as each end spells it, so an encrypted one compares
 * as its ciphertext and no path is decrypted to say so. A marker add is not
 * asked: it stores no claim lines, and its own id and anchor checks cover it.
 */
function duplicateOf(
  page: PageCitations,
  range: SourceRange,
  pageLines: PageLines | undefined,
  pointer?: string,
): PageCitation | undefined {
  // The range is the caller's spelling with the checkout it resolved in, so
  // one path in two repos is two sources. An existing entry encrypted under a
  // key compares as its ciphertext and never matches a plain path.
  const wanted = formatSrc(range);
  return page.citations.find((entry) => {
    const { citation } = entry;
    if (spellSource(citation.source) !== wanted) return false;
    if (pointer !== undefined) return citation.claim?.pointer === pointer;
    if (pageLines === undefined) return citation.claim === undefined;
    const spec = citation.claim?.lines;
    if (spec === undefined) return false;
    const recorded = parseLines(spec);
    if (recorded === undefined) return false;
    const file = toFileLines(recorded, page.bodyLine);
    return file.start === pageLines.start && file.end === pageLines.end;
  });
}

/** Whether a page line can hold no claim at all: it is blank, or it is a fence. */
function holdsNoText(text: string): boolean {
  return text.trim() === "" || ANY_FENCE.test(text);
}

/**
 * The refusal for a claim whose lines hold no text, `at` being the page and
 * the lines as the caller spelled them. Undefined when at least one line
 * carries text. `--quote` never asks, because a quote is fences and content
 * by design.
 */
function emptyClaimRefusal(
  lines: readonly string[],
  pageLines: PageLines,
  at: string,
): string | undefined {
  const span = lines.slice(pageLines.start - 1, pageLines.end);
  if (span.some((text) => !holdsNoText(text))) return undefined;
  if (pageLines.start !== pageLines.end) return `${at} holds no claim text.`;
  const only = span[0] ?? "";
  return only.trim() === "" ? `${at} is blank.` : `${at} is a fence line, not claim text.`;
}

/**
 * The checkout a source is minted in (proposal 0100, decision 4). A prefixed
 * source is looked up in its repo alone. A plain one is the root's whenever
 * the root tracks it, and only otherwise is each declared repo asked, in
 * declaration order. Refusals name an encrypted source by its ciphertext.
 */
async function chooseCheckout(
  range: SourceRange,
  root: Checkout,
  checkouts: CheckoutResolver,
  names: readonly string[],
  key: string | undefined,
): Promise<{ range: SourceRange; checkout: Checkout }> {
  if (range.repo !== undefined) {
    const { repo } = range;
    const checkout = await checkouts(repo);
    if (checkout === undefined) {
      const declared = names.length === 0 ? "" : ` Declared: ${names.join(", ")}.`;
      throw new CiteError(
        `No repo named ${repo}. Declare it under cite.repos in manni.config.yaml, or pass --repo ${repo}=<dir>.${declared}`,
      );
    }
    return { range, checkout };
  }
  // A source that does not decrypt, or that the root tracks, is the root's,
  // and the mint gives today's answer for it.
  const resolved = resolveSourcePath(range, key);
  if ("reason" in resolved || root.index.has(resolved.path) || names.length === 0) {
    return { range, checkout: root };
  }
  const hits: { name: string; checkout: Checkout }[] = [];
  for (const name of names) {
    const checkout = await checkouts(name);
    if (checkout?.index.has(resolved.path) === true) hits.push({ name, checkout });
  }
  const [only] = hits;
  if (only !== undefined && hits.length === 1) {
    return { range: { ...range, repo: only.name }, checkout: only.checkout };
  }
  const shown = range.path;
  if (hits.length > 1) {
    const spellings = hits.map(({ name }) => formatSrc({ ...range, repo: name }));
    throw new CiteError(
      `${shown} is tracked in ${listOf(hits.map((hit) => hit.name))}. Spell the one you mean: ${listOf(spellings, "or")}.`,
    );
  }
  const where = listOf(names, "or");
  throw new CiteError(
    range.encrypted
      ? `No tracked file matches ${shown} under the root, or in ${where}.`
      : `Source not found: ${shown} is not a tracked file under the root, or in ${where}.`,
  );
}

/** A page argument as `add` names its halves. */
function renamed(arg: { page: string; lines?: PageLines }): { page: string; pageLines?: PageLines } {
  return { page: arg.page, ...(arg.lines === undefined ? {} : { pageLines: arg.lines }) };
}

export async function runAdd(opts: AddOptions): Promise<AddResult> {
  const cwd = resolve(opts.cwd ?? process.cwd());
  const run = await resolveCiteRun({
    cwd,
    configPath: opts.configPath,
    noConfig: opts.noConfig,
    inputs: [],
    root: opts.root,
    ...(opts.repos === undefined ? {} : { repos: opts.repos }),
    onConfigLoaded: opts.onConfigLoaded,
    onNotice: opts.onNotice,
    env: opts.env,
  });
  const { root } = run;

  const usingStdin = opts.page === STDIN_TOKEN;
  const asked = usingStdin ? opts : { ...opts, pageLines: undefined, ...renamed(run.systems.argument(opts.page, opts.pageLines, cwd)) };
  const system = systemPage(asked.page) !== undefined;
  if (usingStdin && opts.as === undefined) {
    throw new CiteError(STDIN_REQUIRES_AS);
  }
  // `record#/pains/0` names a value on a strategy record (proposal 0108). The
  // argument splits at its first `#/` only when no file has the whole name
  // and the file before it exists; whether that file is a record is asked
  // once it is read. Anything else is the path it always was.
  let pagePath = asked.page;
  let pointer = opts.pagePointer;
  const cut = opts.page.indexOf("#/");
  if (!usingStdin && !system && pointer === undefined && cut > 0 && !existsSync(resolve(cwd, opts.page))) {
    if (existsSync(resolve(cwd, opts.page.slice(0, cut)))) {
      pagePath = opts.page.slice(0, cut);
      pointer = opts.page.slice(cut + 1);
    }
  }
  if (usingStdin) refuseStdin(opts.as);
  // `-` names no file: nothing to resolve, and nothing to write back to.
  const path = usingStdin || system ? undefined : resolve(cwd, pagePath);
  const label = path !== undefined ? toPosix(relative(cwd, path)) : system ? pagePath : STDIN_LABEL;
  // A reader's command takes its extension's files, unless `--as` says otherwise.
  const reader = usingStdin || opts.as !== undefined ? undefined : run.systems.readerOf(label);
  const as = opts.as ?? reader;
  const content = system || reader !== undefined
    ? (await requireSystemPage(run.systems, label, path)).content
    : path === undefined
      ? (opts.stdinContent ?? "")
      : await readPageFile(path, label, as);
  // A pointer on a page that is not a record reads as today: the whole
  // argument is a path, and no file has that name.
  if (pointer !== undefined && !recordContent(label, content, as)) {
    throw new CiteError(`File not found: "${label}#${pointer}". Check the path. Named paths resolve from the working directory.`);
  }

  // The manifests that own `citations`, if any collection declares one. The
  // page is labelled from the working directory here, so membership is
  // measured from there too.
  const sidecars = await sidecarsFor(run, {
    base: cwd,
    // A `{page}` manifest (0058) is read for the one page being cited.
    ...(path === undefined ? {} : { pages: [path] }),
  });
  const firstManifest = sidecars?.manifests[0];
  if (usingStdin && firstManifest !== undefined) {
    const keyedBy = firstManifest.join === "path" ? "path" : firstManifest.join;
    throw new CiteError(
      `A page read from stdin has no path, and its citations live in ${firstManifest.file}, which is keyed by ${keyedBy}.`,
    );
  }
  const sidecar: PageSidecar | undefined = usingStdin
    ? undefined
    : await sidecars?.forPage(label, content, as);
  const owner = sidecar?.owner;

  const page = readPage(label, content, {
    ...(as === undefined ? {} : { format: as }),
    // The entries already there are the manifest's, so `--id` uniqueness and
    // the marker checks are measured against them and not against a page
    // that carries none.
    ...(sidecar?.citations === undefined ? {} : { citations: sidecar.citations }),
    ...(owner === undefined ? {} : { owned: { file: owner.file, collection: owner.collection } }),
  });
  const { format } = page;

  const { pageLines } = asked;
  const marker = opts.marker === true;
  const quote = opts.quote === true;
  const at = pageLines === undefined ? "" : `${label}:${spellLines(pageLines)}`;

  // A page manni only reads has nowhere of its own to keep an entry or a marker.
  if (!usingStdin && isReadOnly(label, as)) {
    if (marker) {
      throw new CiteError(`--marker writes into the page, and manni only reads ${label}. Drop --marker.`);
    }
    if (owner === undefined) {
      throw new CiteError(
        `${label} has nowhere to keep citations. Add a collection whose paths cover it and whose externalMetadata owns citations.`,
      );
    }
  }

  // Composition first: these need no source and no search.
  if (marker && pointer !== undefined) {
    throw new CiteError("--marker anchors body text, so it takes page lines, not a pointer.");
  }
  // The value the pointer names, looked up once: the refusals check it, and the claim hashes it.
  const held = pointer === undefined ? undefined : valueAt(page.metadata.data, pointer);
  if (pointer !== undefined) {
    const refused = pointerRefusal(held, pointer, `${label}#${pointer}`);
    if (refused !== undefined) throw new CiteError(refused);
  }
  if (marker && pageLines === undefined) {
    throw new CiteError(`--marker needs the page lines to anchor: ${label}:L.`);
  }
  if (opts.encryptClaim === true && pointer !== undefined) {
    throw new CiteError("--encrypt-claim covers page lines, not a pointer. A record's values are read in the open.");
  }
  if (opts.encryptClaim === true && pageLines === undefined) {
    throw new CiteError(`--encrypt-claim needs the claim's lines: ${label}:L.`);
  }
  if (marker && opts.id === undefined) {
    throw new CiteError("--marker needs --id: the marker names the entry.");
  }
  const wide = pageLines === undefined ? undefined : tooWide(pageLines);
  if (wide !== undefined) throw new CiteError(`Invalid range "${at}": it ${wide}.`);
  if (quote && pageLines === undefined) {
    throw new CiteError(`--quote needs the block's lines: ${label}:L1-L2.`);
  }
  if (opts.id !== undefined && !ID.test(opts.id)) {
    throw new CiteError(
      `Invalid id "${opts.id}": use lowercase letters, digits and hyphens, starting with a letter or digit.`,
    );
  }
  if (opts.id !== undefined && page.citations.some((c) => c.citation.id === opts.id)) {
    throw new CiteError(`${label} already has an entry ${opts.id}.`);
  }
  // A marker naming this id, with no entry for it: written ahead of its entry,
  // or its entry went away. The first one is the one a check anchors the id to.
  // Claim lines or a pointer beside it are `anchor-invalid`, so with or without
  // `--marker` a claim on this id can only be the marker's (proposal 0127). A
  // bare pin asks for no claim, which is legal beside a marker. Each `?? ""`
  // below is for the compiler: a marker names only ids, so none ever fires.
  const waiting =
    opts.id === undefined || (pageLines === undefined && pointer === undefined)
      ? undefined
      : page.statements.find((s) => s.payload.kind === "ref" && s.payload.ids.includes(opts.id ?? ""));
  /** The id of an entry on the marker whose kind differs from this add's `quote`: a check calls that a mix. */
  const otherKind = (statement: InlineStatement): string | undefined =>
    page.citations.find(
      (entry) => entry.marker === statement && (entry.citation.quote === true) !== quote,
    )?.citation.id;
  if (waiting !== undefined) {
    const named = `${label} already has a marker ${opts.id ?? ""} at line ${String(waiting.line)}`;
    const anchor = anchoredLines(content, waiting.end, format, quote);
    if (anchor === undefined) {
      throw new CiteError(`${named}, which anchors nothing. Move it above the text it cites.`);
    }
    if (pageLines === undefined || pageLines.start < anchor.start || pageLines.end > anchor.end) {
      throw new CiteError(`${named}, which anchors ${spellAt(anchor)}. Cite a line there, or move the marker.`);
    }
    const mixed = otherKind(waiting);
    if (mixed !== undefined) {
      throw new CiteError(
        `The marker at line ${String(waiting.line)} also names ${mixed}, and a quote entry cannot share a marker with a non-quote entry. Give the quote its own marker.`,
      );
    }
  }
  const marked = marker || waiting !== undefined;
  const lines = splitLines(content);
  if (pageLines !== undefined) {
    if (pageLines.end > lines.length) {
      throw new CiteError(`${at} is past the end of the page (${String(lines.length)} lines).`);
    }
    if (pageLines.start < page.bodyLine) {
      // On a record, the value on that line is citable by its pointer (0108).
      if (!page.record) throw new CiteError(`${at} is in the frontmatter. A claim is body text.`);
      const named = pointerAtLine(page.metadata, pageLines.start);
      throw new CiteError(
        named === undefined
          ? `${at} is in the frontmatter, and starts no value. Cite a value as ${label}#/<key>.`
          : `${at} is in the frontmatter. Cite the value there as ${label}#${named}.`,
      );
    }
    if (quote && !isLinePerBlock(format)) {
      const span = fenceSpanAt(content, pageLines.start, format);
      if (span === undefined || span.end !== pageLines.end) {
        throw new CiteError(`${at} is not a fenced block, so it cannot be a quote.`);
      }
    } else if (!marked) {
      // A pin over a fence or a blank line holds for as long as the page has
      // one, so a check would call it `current` whatever the prose does.
      const empty = emptyClaimRefusal(lines, pageLines, at);
      if (empty !== undefined) throw new CiteError(empty);
    }
    // `add` does not move a marker it did not write, so it refuses to write
    // where a misplaced one would make its entry wrong (proposal 0054). The
    // marker being adopted is the exception: `update` moves a marker only once
    // it names an entry, and this run is what gives it one.
    const split = misplacedMarkers(page, lines).filter((found) => found.line !== waiting?.line);
    const held = split.find(
      (found) => found.line >= pageLines.start && found.line <= pageLines.end,
    );
    if (held !== undefined) {
      throw new CiteError(
        `${at} holds the marker at line ${String(held.line)}, which splits its paragraph. Run manni cite update first.`,
      );
    }
    const inside = marked
      ? split.find(
          (found) => pageLines.start >= found.unit.start && pageLines.start <= found.unit.end,
        )
      : undefined;
    if (inside !== undefined) {
      throw new CiteError(
        `${at} is in the paragraph at ${spellAt(inside.unit)}, which the marker at line ${String(inside.line)} splits. Run manni cite update first.`,
      );
    }
  }

  // Git is used whenever it is there, as on check and update: the index is
  // `git ls-files` and the commit is HEAD. Where it is not, a walk and none.
  const client = opts.gitClient ?? gitClient(root);
  const sourceIndex = await sourceIndexFor(root, client);
  // Parsed once, here: the mint reads this range and never a printed one. It
  // gains a repo when one declared checkout, and not the root, tracks it.
  const systemPageSource = systemSource(run.systems, opts.src);
  if (systemPageSource?.repo !== undefined) await requireSystemPage(run.systems, `${systemPageSource.repo}:${systemPageSource.path}`);
  const checkouts = checkoutResolver({ root, index: sourceIndex, git: client }, run.repos, run.systems);
  const top = (await checkouts(undefined)) ?? { root, index: sourceIndex, git: client };
  const { range: srcRange, checkout } = await chooseCheckout(
    systemPageSource ?? parseSrc(opts.src),
    top,
    checkouts,
    Object.keys(run.repos),
    run.key,
  );

  // The same claim on the same source twice is one citation reported twice,
  // and the second is what a re-run of a script writes.
  const duplicate = marked ? undefined : duplicateOf(page, srcRange, pageLines, pointer);
  if (duplicate !== undefined) {
    const src = shortSrc(spellSource(duplicate.citation.source));
    const what =
      pointer !== undefined
        ? `an entry for ${pointer} and ${src}`
        : pageLines === undefined
          ? `a bare pin for ${src}`
          : `an entry for ${spellAt(pageLines)} and ${src}`;
    throw new CiteError(`${label} already has ${what} (${entryName(duplicate)}).`);
  }

  // The marker goes in before the claim is pinned, because what it anchors is
  // what the claim pins. Everything below counts lines in `body`, the page
  // with the marker, and the frontmatter append shifts them once at the end.
  let body = content;
  let markerAt: number | undefined;
  /** Whether the id joined a marker already there, rather than getting a line. */
  let markerJoined = false;
  /** Whether the marker was there already and named the id, so the body is unchanged. */
  let markerAdopted = false;
  let claimSpan: PageLines | undefined;
  let claim: CitationClaim | undefined;
  // Where else the claim's text sits, for the notice at the end of the run.
  let elsewhere: PageLines[] = [];
  // Entries whose claim lines sit below a marker move down with the text.
  let shifted: Shifted = { frontmatter: [], manifest: new Map() };
  if (marked && pageLines !== undefined) {
    // The marker goes above the paragraph or block holding the lines, below
    // any markers already stacked there, at its indentation, and the lines
    // must stay inside it.
    // A marker line is never part of a pin, so a marker written there would
    // change what the line below it pins. The refusal is keyed to the line
    // rather than to what the marker names.
    if (isMarkerLine(lines[pageLines.start - 1] ?? "", format)) {
      throw new CiteError(
        `${label}:${String(pageLines.start)} is a marker line. A marker there would change its pin.`,
      );
    }
    const holding = unitHolding(content, pageLines.start, format, {
      offset: page.bodyOffset,
      line: page.bodyLine,
    });
    if (holding === undefined) {
      throw new CiteError(`${at} has no paragraph or block for a marker to anchor.`);
    }
    if (pageLines.end > holding.end) {
      throw new CiteError(
        `${at} runs past the ${holding.kind} at ${spellAt(holding)}. A marker anchors one paragraph.`,
      );
    }
    // A marker pins everything it anchors, so the range limit applies to that.
    const unitWide = tooWide({ start: holding.start, end: holding.end });
    if (unitWide !== undefined) {
      throw new CiteError(
        `${at} is in a ${holding.kind} at ${spellAt(holding)} that ${unitWide}. A marker anchors the whole ${holding.kind}.`,
      );
    }
    // The marker nearest the anchored text: the one on the text own line when
    // there is one, else the last marker line above it. A reader associates
    // the nearest comment with the prose, and appending there needs no other
    // line to move (proposal 0056).
    const above = page.statements.filter((s) => s.anchorLine === holding.start);
    const nearest = above[above.length - 1];
    // A marker already holding the cap takes no more, so the twenty-sixth
    // citation gets a marker line of its own. Refusing would leave no way to
    // cite the paragraph short of editing the line by hand. A marker the
    // scanner could not read is left alone for the same reason.
    //
    // So is one whose delimiters sit on different lines. That parses, but
    // respelling it folds it onto one line, and the claims below it would
    // then all be one line out while this path shifts nothing.
    //
    // And so is one naming an entry of the other kind, since a quote and a
    // plain entry on one marker are `anchor-invalid`, and two markers are not.
    const held =
      nearest !== undefined &&
      nearest.payload.kind === "ref" &&
      nearest.payload.ids.length < MAX_IDS_PER_MARKER &&
      !/[\r\n]/.test(nearest.raw) &&
      otherKind(nearest) === undefined
        ? nearest.payload.ids
        : undefined;
    /** Where the marker ends in `body`, so what follows it can be anchored. */
    let after: number;
    if (waiting !== undefined) {
      // The marker already says everything the page has to, so no line changes
      // and nothing below it moves.
      after = waiting.end;
      markerAt = waiting.line;
      markerAdopted = true;
    } else if (nearest !== undefined && held !== undefined) {
      body = respellStatement(content, nearest, [...held, opts.id ?? ""]);
      // Joining changes one line in place, so nothing below it moves and no
      // claim on the page is re-spelled.
      after = nearest.end + (body.length - content.length);
      markerAt = nearest.line;
      markerJoined = true;
    } else {
      shifted = shiftedEntries({
        citations: page.citations,
        at: [holding.start],
        delta: 1,
        bodyLine: page.bodyLine,
        label,
      });
      const statement =
        markerIndent(content, holding.start, format, page.bodyLine) +
        formatStatement(format, { kind: "ref", ids: [opts.id ?? ""] });
      const insertAt = offsetOfLine(content, holding.start);
      body = insertStatementBefore(content, insertAt, statement);
      after = insertAt + statement.length;
      markerAt = holding.start;
    }
    const unit = anchoredLines(body, after, format, quote);
    const pin = unit === undefined ? undefined : pinOfLines(splitLines(body), unit);
    if (unit === undefined || pin === undefined) {
      throw new CiteError(`${at} has no paragraph or block for a marker to anchor.`);
    }
    for (const { index, lines: moved } of shifted.frontmatter) {
      body = spliceEntryField(body, format, index, ["claim", "lines"], moved);
    }
    claimSpan = unit;
    claim = { integrity: pin };
  } else if (pageLines !== undefined) {
    const pin = pinOfLines(lines, pageLines);
    if (pin === undefined) {
      throw new CiteError(`${at} is past the end of the page (${String(lines.length)} lines).`);
    }
    claimSpan = pageLines;
    claim = { lines: lineSpec(toBodyLines(pageLines, page.bodyLine)), integrity: pin };
    elsewhere = otherClaimSpans(lines, pageLines, pin, page.bodyLine);
  } else if (pointer !== undefined) {
    // The refusals above settled that the pointer names a plain value, so
    // this throw is unreachable. It keeps an absent value from being hashed.
    if (held === undefined) throw new CiteError(`${label}#${pointer} names no value in the page's metadata.`);
    claim = { pointer, integrity: valuePin(held.value) };
  }

  const mint = (key: string | undefined, encrypt: boolean): Promise<Citation> =>
    mintSource(srcRange, checkout, {
      ...(opts.id === undefined ? {} : { id: opts.id }),
      ...(claim === undefined ? {} : { claim }),
      ...(quote ? { quote: true } : {}),
      ...(opts.commitSha === false ? { commitSha: false as const } : {}),
      encrypt,
      ...(key === undefined ? {} : { key }),
    });

  // The source's encryption follows the key: an available one encrypts it,
  // with no flag to remember. `--encrypt` asks for a key when there is none,
  // and `--no-encrypt` leaves the source plain. A claim's hash is encrypted
  // only on request, whatever key there is (proposal 0138). With a key in hand
  // this mint is the citation written. Without one it is plain, and settles
  // every refusal that needs no key before the question is put, so a refused
  // add never leaves a key behind.
  const encryptClaim = opts.encryptClaim === true;
  const needsKey = (opts.encrypt === true || encryptClaim) && run.key === undefined;
  let citation = await mint(run.key, run.key !== undefined && opts.encrypt !== false);

  if (quote && claimSpan !== undefined) {
    // The lines inside the fences are what the source has to match.
    const cited = await citedText(checkout, srcRange, run.key);
    const inside = insideOf(splitLines(body), claimSpan, format);
    if (!blockMatches(inside, cited)) {
      throw new CiteError(`The block at ${at} does not reproduce ${opts.src}.`);
    }
  }

  let key = run.key;
  if (needsKey) {
    ({ key } = await ensureEncryptionKey({
      subject: opts.encrypt === true ? opts.src : `The claim at ${at}`,
      cwd,
      file: run.configFile ?? null,
      env: opts.env,
      confirm: opts.confirm,
      notice: (message) => {
        opts.onNotice?.(message);
      },
      toError: (message) => new CiteError(message),
    }));
    // A key made for the claim alone does not reach the source.
    if (opts.encrypt === true) citation = await mint(key, true);
  }
  if (encryptClaim && claim !== undefined && claimSpan !== undefined) {
    const keyed = pinOfLines(splitLines(body), claimSpan, key);
    if (keyed === undefined) throw new CiteError(`${at} is past the end of the page (${String(lines.length)} lines).`);
    claim = { ...claim, integrity: keyed };
    citation = { ...citation, claim };
  }

  // The first pinned source line, so the report shows what the range caught
  // and a mis-typed one is visible at write time. A whole file has no first
  // line worth naming, and an encrypted source is never spelled in the open.
  let sourceLine: string | undefined;
  if (srcRange.start !== undefined && !isEncryptedValue(citation.source.file)) {
    const read = await readSource(checkout.root, checkout.index, srcRange, undefined);
    if (read.kind === "ok") sourceLine = splitLines(read.text)[srcRange.start - 1];
  }

  // Where the entry goes follows the config, not a flag: a collection whose
  // manifest owns `citations` keeps them there, and the page is left alone
  // but for a marker.
  const manifests = new ManifestSet();
  let placed: AddResult["manifest"];
  /** Which item of the entry's `citations` this run added, for the line report. */
  let index = 0;
  if (owner !== undefined) {
    if (sidecar?.entry === undefined) {
      throw new CiteError(
        `${label} carries no ${owner.join}: value, so its citations cannot be keyed in ${owner.file}.`,
      );
    }
    const existing = (sidecar.citations ?? []).map((input, index) => {
      const moved = shifted.manifest.get(index);
      return moved === undefined ? input.entry : withClaimLines(input.entry, moved);
    });
    const list = [...existing, entryObject(citation)];
    index = list.length - 1;
    const at = await manifests.write(owner, sidecar.entry, list, index);
    const [changed] = manifests.changed();
    placed = {
      file: at.file,
      line: at.line,
      content: changed?.text ?? "",
      diff: changed?.diff ?? "",
      written: false,
    };
  }

  // A page with no frontmatter also gains a blank line between the new block
  // and its text. That line is the body's, so stored claim lines move with it.
  if (owner === undefined && claim?.lines !== undefined && pageLines !== undefined) {
    const placed = appendFrontmatterCitation(body, format, citation, label);
    const gained = bodyLength(placed) - bodyLength(body);
    const { start, end } = toBodyLines(pageLines, page.bodyLine);
    const lines = lineSpec({ start: start + gained, end: end + gained });
    citation = { ...citation, claim: { ...claim, lines } };
  }
  const after = owner === undefined ? appendFrontmatterCitation(body, format, citation, label) : body;
  // The append only adds lines above the text, so every body line moves by
  // exactly what the page grew. The marker sits in `body` already, so it is
  // counted on both sides. An entry written to a manifest moves nothing.
  const shift = splitLines(after).length - splitLines(body).length;

  const result: AddResult = {
    file: label,
    citation,
    placed: owner === undefined ? "frontmatter" : "manifest",
    content: after,
    diff: unifiedDiff(label, content, after),
    written: false,
    ...(sourceLine === undefined ? {} : { sourceLine }),
    ...(placed === undefined ? {} : { manifest: placed }),
  };
  if (markerAt !== undefined) result.markerLine = markerAt + shift;
  if (markerJoined) result.markerJoined = true;
  if (markerAdopted) result.markerAdopted = true;
  if (claimSpan !== undefined) {
    result.claimLines = { start: claimSpan.start + shift, end: claimSpan.end + shift };
  }

  // A manifest entry leaves the page byte for byte as it was, unless a
  // marker went into the body; there is then nothing to write.
  result.written = path !== undefined && opts.dryRun !== true && after !== content;
  if (result.written && path !== undefined) await writeFileAtomic(path, after);
  // The entry goes in under compare-and-swap, so what lands may be a replay
  // onto a manifest another command wrote while this one was running. The
  // report names the bytes and the line that actually landed, not the ones
  // this run spliced from.
  if (result.manifest !== undefined && opts.dryRun !== true) {
    const [settled] = await manifests.commit();
    if (owner !== undefined && sidecar?.entry !== undefined) {
      result.manifest.line = manifests.lineOf(owner, sidecar.entry, index) ?? result.manifest.line;
    }
    if (settled !== undefined) {
      result.manifest.content = settled.text;
      result.manifest.diff = settled.diff;
    }
    result.manifest.written = true;
  }
  // The claim's text repeats, so a later move of it could not be told apart
  // from its copies. Said once the entry is written: it is not a refusal, and
  // the lines it names are the page's own after the write.
  if (elsewhere.length > 0) {
    const named = elsewhere.map((span) => ({ start: span.start + shift, end: span.end + shift }));
    const who = citation.id === undefined ? "" : `${citation.id}: `;
    opts.onNotice?.(
      `${who}the claim's text also appears at ${spellElsewhere(named)}, so a move would be ambiguous. Use --marker, or pin more lines.`,
    );
  }
  // A commit was wanted (no --no-commit-sha) and git had none to give. Said
  // once the add has succeeded, so a refused add says nothing about git.
  if (opts.commitSha !== false && checkout.system === undefined && !(await checkout.git.available())) {
    opts.onNotice?.(checkoutNotice(checkout.repo, GIT_UNAVAILABLE_COMMIT));
  }
  return result;
}

/** How many lines a page's body has, from the first line after its frontmatter. */
function bodyLength(content: string): number {
  return splitLines(content).length - bodyLineOf(content, locateFrontmatter(content)?.closeEnd ?? 0) + 1;
}
