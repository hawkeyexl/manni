/**
 * Read a page's citations and its markers.
 *
 * Entries come from the frontmatter (via meta's extractor for the format), or
 * from `CheckPageOptions.citations` when a manifest owns them; either way each
 * one is validated against the registered `manni:citations:1.4.0` schema and
 * carries where it sits.
 * Markers are `cite <id> [<id>…]` comments in the body, resolved to the
 * entries they name, so each citation knows what anchors it. Every id one
 * marker names anchors the same text, so every claim under it pins the same
 * bytes and holds the same hash (proposal 0056).
 *
 * The findings made here are the ones that need no source: `entry-invalid`,
 * `marker-invalid`, `marker-orphan`, `marker-repeated` and `anchor-invalid`.
 */
import { extname } from "node:path";
import * as Ajv2020Ns from "ajv/dist/2020.js";
import type { ValidateFunction } from "ajv/dist/2020.js";
import citationsSchema from "../../meta/schemas/citations/1.2.0.json" with { type: "json" };
import currentCitationsSchema from "../../meta/schemas/citations/1.4.0.json" with { type: "json" };
import { RECORD_TYPES } from "../../strategy/types.js";
import {
  extractorForExtension,
  locateFrontmatter,
  type ExtractedMetadata,
  type MetadataExtractor,
} from "../../meta/index.js";
import { hasFrontmatterFence } from "../../meta/internal.js";
import { isEncryptedValue } from "../../shared/encryption.js";
import { CiteError } from "../errors.js";
import type {
  Citation,
  CitationFinding,
  CitationInput,
  CitationOrigin,
  CiteRule,
  PageCitation,
  PageCitations,
} from "../types.js";
import { isKeyedPin } from "./hash.js";
import { parseLines, spellSource, tooWide } from "./range.js";
import { DEFAULT_SEVERITY, ruleId } from "./severity.js";
import { bodyLineOf } from "../../shared/pin.js";
import { parseStatements } from "./statements.js";
import { isCiteOnly } from "../../shared/cite-only.js";
import { DOCX, isLinePerBlock, pageExtensions, pageFormat, textFormat } from "../readers/index.js";

export { MAX_IDS_PER_MARKER } from "./statements.js";
export { bodyLineOf };

export const MAX_MARKERS_PER_PAGE = 500;

/** Formats whose leading fenced block, if any, is not frontmatter. */
const ELEMENT_BACKED = new Set(["html", "xml"]);
/** Formats whose only metadata channel is a fenced block. */
const FENCE_ONLY = new Set(["markdown", "mdx"]);

/** What a marker with a JSON payload is told, since an entry never lives in the body. */
export const MARKER_JSON =
  "invalid marker: a marker names entry ids, not an entry. Move the entry to citations:, in frontmatter or the sidecar, and name its id.";

export interface ReadPageOptions {
  /** Extractor name; derived from the file's extension when absent. */
  format?: string;
  /**
   * The page's citations as a manifest owns them, already merged. Given, the
   * page's own frontmatter `citations` is not read.
   */
  citations?: readonly CitationInput[];
  /**
   * The manifest that owns this page's `citations`, when one does. A page
   * that also carries its own is `entry-invalid`: neither channel wins, and
   * the discarded value would be exactly the one nobody checked.
   */
  owned?: { file: string; collection: string };
  /**
   * `false` reads the entries alone, for a caller that only counts them: no
   * marker is parsed, so no marker finding is raised and none is anchored.
   */
  markers?: boolean;
}

/** Meta's `external:owned` sentence, said by `cite check` under `entry-invalid`. */
export function ownedMessage(owner: { file: string; collection: string }): string {
  return `"citations" is owned by manifest ${owner.file} (collection ${owner.collection}); remove it from the document`;
}

// ajv is CommonJS with a default export; under NodeNext the constructor lives
// on `.default`, as src/meta/core/validator.ts notes.
type AjvCtor = typeof import("ajv/dist/2020.js").default;
const Ajv2020 = Ajv2020Ns.default as unknown as AjvCtor;

const entryValidators = new Map<string, ValidateFunction>();

function compileEntryValidator(schema: { $id: string }): ValidateFunction {
  const held = entryValidators.get(schema.$id);
  if (held) return held;
  const ajv = new Ajv2020({ allErrors: false, strict: false });
  ajv.addSchema(schema);
  const made = ajv.compile({ $ref: `${schema.$id}#/$defs/citationEntry` });
  entryValidators.set(schema.$id, made);
  return made;
}

/** Whether a page's own metadata makes it a strategy record: `type` is audience, persona or journey (0102 decision 1). */
export function isStrategyRecord(data: Record<string, unknown>): boolean {
  return (RECORD_TYPES as readonly unknown[]).includes(data.type);
}

/**
 * Ajv validation of one entry object against `$defs.citationEntry`; the first
 * error text, or undefined. Entries are read under `manni:citations:1.4.0`.
 * A pointer claim belongs on a strategy record (proposal 0108), so on any
 * other page an entry with one is read under 1.2.0, which has no such key.
 */
export function validateEntry(entry: unknown, record = false): string | undefined {
  const pointed = isRecord(entry) && isRecord(entry.claim) && entry.claim.pointer !== undefined;
  const validate = compileEntryValidator(pointed && !record ? citationsSchema : currentCitationsSchema);
  if (validate(entry)) return undefined;
  const first = validate.errors?.[0];
  if (!first) return "invalid entry";
  return `${first.instancePath} ${first.message ?? "is invalid"}`.trim();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Copy a validated entry into the `Citation` shape, field by field. */
function toCitation(entry: Record<string, unknown>): Citation {
  const source = isRecord(entry.source) ? entry.source : {};
  const citation: Citation = {
    source: {
      file: String(source.file),
      integrity: String(source.integrity),
    },
  };
  if (typeof source.lines === "number" || typeof source.lines === "string") {
    citation.source.lines = source.lines;
  }
  if (typeof source["commit-sha"] === "string") {
    citation.source["commit-sha"] = source["commit-sha"];
  }
  if (typeof source.repo === "string") citation.source.repo = source.repo;
  if (typeof entry.id === "string") citation.id = entry.id;
  if (isRecord(entry.claim)) {
    const claim = entry.claim;
    citation.claim = { integrity: String(claim.integrity) };
    if (typeof claim.lines === "number" || typeof claim.lines === "string") {
      citation.claim.lines = claim.lines;
    }
    if (typeof claim.pointer === "string") citation.claim.pointer = claim.pointer;
  }
  if (typeof entry.quote === "boolean") citation.quote = entry.quote;
  return citation;
}

type FindingExtra = Pick<CitationFinding, "line" | "id" | "src" | "index" | "file">;

function finding(rule: CiteRule, message: string, extra: FindingExtra): CitationFinding {
  const level = DEFAULT_SEVERITY[rule];
  const out: CitationFinding = {
    rule,
    ruleId: ruleId(rule),
    // The caller re-applies the configured severity table; no page-side rule
    // defaults to `off`, so there is nothing to collapse.
    severity: level === "off" ? "error" : level,
    message,
  };
  if (extra.line !== undefined) out.line = extra.line;
  if (extra.file !== undefined) out.file = extra.file;
  if (extra.id !== undefined) out.id = extra.id;
  if (extra.src !== undefined) out.src = extra.src;
  if (extra.index !== undefined) out.index = extra.index;
  return out;
}

/** `<id>: <text>`, or the text alone for an entry with no id. */
function named(id: string | undefined, text: string): string {
  return id === undefined ? text : `${id}: ${text}`;
}

/** The `id`/`src` a finding carries for an entry that may not have validated. */
function subjectOf(entry: unknown): Pick<FindingExtra, "id" | "src"> {
  const out: Pick<FindingExtra, "id" | "src"> = {};
  if (!isRecord(entry)) return out;
  if (typeof entry.id === "string") out.id = entry.id;
  if (isRecord(entry.source) && typeof entry.source.file === "string") out.src = entry.source.file;
  return out;
}

export function pickExtractor(file: string, format: string | undefined): MetadataExtractor {
  const held = textFormat(file, format);
  if (held !== undefined) return held;
  if (format !== undefined) {
    const forced = pageFormat(format);
    if (forced === undefined) {
      throw new CiteError(
        `Unknown format "${format}". Supported extensions: ${pageExtensions().join(", ")}.`,
      );
    }
    return forced;
  }
  const extension = extname(file);
  const byExt = isCiteOnly(file) ? DOCX : extractorForExtension(extension);
  if (!byExt) {
    throw new CiteError(
      `Unsupported file type "${extension}" for "${file}". Supported: ${pageExtensions().join(", ")}. Use --as to override.`,
    );
  }
  return byExt;
}

function byLine(a: CitationFinding, b: CitationFinding): number {
  return (a.line ?? Number.MAX_SAFE_INTEGER) - (b.line ?? Number.MAX_SAFE_INTEGER);
}


/**
 * A page's citation entries as they are written, each with where it sits: the
 * manifest's when one owns them, else the page's own frontmatter. The entries
 * are raw, so one the schema refuses is still in the list at its own index,
 * which is how `remove` reaches an entry `check` can only report.
 */
export function citationInputs(
  file: string,
  extracted: ExtractedMetadata,
  injected?: readonly CitationInput[],
): CitationInput[] {
  if (injected !== undefined) return [...injected];
  const raw: unknown = extracted.data.citations;
  const list: unknown[] = Array.isArray(raw) ? (raw as unknown[]) : [];
  return list.map((entry, index) => {
    const origin: CitationInput["origin"] = { kind: "frontmatter", file };
    const line = extracted.lineFor(`/citations/${String(index)}`);
    if (line !== undefined) origin.line = line;
    return { entry, origin };
  });
}

export function readPage(
  file: string,
  content: string,
  opts?: ReadPageOptions,
): PageCitations {
  const extractor = pickExtractor(file, opts?.format);
  const format = extractor.name;
  // An opening fence with no close is not a block, so the extractor reads no
  // metadata and every entry the page carries would silently vanish. rst and
  // asciidoc read a stray fence as body on purpose, ahead of their native
  // headers; the fence-only formats have no such reading.
  if (FENCE_ONLY.has(format) && hasFrontmatterFence(content) && locateFrontmatter(content) === null) {
    throw new CiteError(
      `${file}: Unterminated front matter fence: the opening fence has no matching close, so the page's citations cannot be read. Add a closing fence.`,
    );
  }
  const extracted = extractor.extract(content, file);
  const data = extracted.data;
  const bodyOffset = (ELEMENT_BACKED.has(format) || isLinePerBlock(format))
    ? 0
    : (locateFrontmatter(content)?.closeEnd ?? 0);
  const bodyLine = bodyLineOf(content, bodyOffset);
  // The test is per page, so a repository with records keeps every other
  // page's behaviour (proposal 0108).
  const record = isStrategyRecord(data);

  const findings: CitationFinding[] = [];
  const citations: PageCitation[] = [];
  /** Entries by id, for marker resolution. */
  const byId = new Map<string, PageCitation>();
  /** Every id seen, for uniqueness. */
  const ids = new Set<string>();
  /** The first marker naming an entry, by entry. */
  const markedAt = new Map<PageCitation, number>();

  // The page root reserves the whole `citation-` prefix, so a typo fails
  // loudly rather than passing as a key of somebody else's.
  for (const key of Object.keys(data)) {
    if (!key.startsWith("citation-")) continue;
    findings.push(
      finding(
        "entry-invalid",
        `"${key}" is not a citations key; the page root reserves the citation- prefix`,
        { line: extracted.lineFor(`/${key}`) },
      ),
    );
  }

  const injected = opts?.citations;
  const rawCitations = data.citations;
  // The page carries a key a manifest owns (0020 across files). The page's
  // own entries are still read and checked, so the report shows what the
  // page would publish; the finding says the manifest is the one authority.
  if (opts?.owned !== undefined && rawCitations !== undefined) {
    findings.push(
      finding("entry-invalid", ownedMessage(opts.owned), {
        line: extracted.lineFor("/citations"),
      }),
    );
  }
  if (injected === undefined && rawCitations !== undefined && !Array.isArray(rawCitations)) {
    findings.push(
      finding("entry-invalid", "citations must be an array of entries", {
        line: extracted.lineFor("/citations"),
      }),
    );
  }
  const inputs = citationInputs(file, extracted, injected);

  inputs.forEach((input, index) => {
    const origin: CitationOrigin = { ...input.origin, index };
    /** Where a finding about the entry itself sits: the entry's own line, in its own file. */
    const where: FindingExtra = { index };
    if (origin.line !== undefined) where.line = origin.line;
    if (origin.kind === "manifest") where.file = origin.file;

    const entry = input.entry;
    // A claim with both places is 1.3.0's `not`, which Ajv would word as
    // "must NOT be valid"; this says which two keys to choose between.
    if (
      record &&
      isRecord(entry) &&
      isRecord(entry.claim) &&
      entry.claim.lines !== undefined &&
      entry.claim.pointer !== undefined
    ) {
      const id = typeof entry.id === "string" ? entry.id : undefined;
      findings.push(
        finding("entry-invalid", named(id, "claim has lines and a pointer. Keep one."), {
          ...where,
          ...subjectOf(entry),
        }),
      );
      return;
    }
    const error = validateEntry(entry, record);
    if (error !== undefined || !isRecord(entry)) {
      findings.push(finding("entry-invalid", error ?? "must be object", { ...where, ...subjectOf(entry) }));
      return;
    }
    const citation = toCitation(entry);
    const subject: FindingExtra = { ...where, src: spellSource(citation.source) };
    if (citation.id !== undefined) subject.id = citation.id;

    // A range that ends before it starts: the schema cannot compare two
    // numbers, so the rule is kept here.
    const bad = (["claim", "source"] as const).find((end) => {
      const lines = end === "claim" ? citation.claim?.lines : citation.source.lines;
      return lines !== undefined && parseLines(lines) === undefined;
    });
    if (bad !== undefined) {
      const lines = bad === "claim" ? citation.claim?.lines : citation.source.lines;
      findings.push(
        finding(
          "entry-invalid",
          named(citation.id, `${bad}.lines "${String(lines)}" ends before it starts`),
          subject,
        ),
      );
      return;
    }

    // A range wider than the cap is refused at either end (proposal 0044).
    const wide = (["claim", "source"] as const)
      .map((end) => {
        const lines = end === "claim" ? citation.claim?.lines : citation.source.lines;
        const parsed = lines === undefined ? undefined : parseLines(lines);
        const reason = parsed === undefined ? undefined : tooWide(parsed);
        return reason === undefined ? undefined : `${end}.lines "${String(lines)}" ${reason}`;
      })
      .find((message) => message !== undefined);
    if (wide !== undefined) {
      findings.push(finding("entry-invalid", named(citation.id, wide), subject));
      return;
    }

    // The pin's prefix says how it was taken, and only an encrypted source
    // carries a keyed one.
    const encrypted = isEncryptedValue(citation.source.file);
    if (encrypted !== isKeyedPin(citation.source.integrity)) {
      findings.push(
        finding(
          "entry-invalid",
          named(
            citation.id,
            encrypted
              ? "an encrypted source is pinned with hmac-sha256-, not sha256-."
              : "a plain source is pinned with sha256-, not hmac-sha256-.",
          ),
          subject,
        ),
      );
      return;
    }

    const page: PageCitation = { citation, origin };
    citations.push(page);
    if (citation.id !== undefined) {
      if (ids.has(citation.id)) {
        findings.push(
          finding("entry-invalid", `duplicate id "${citation.id}". Give each entry its own id.`, subject),
        );
      } else {
        ids.add(citation.id);
        byId.set(citation.id, page);
      }
    }
  });

  // Markers.
  const body = content.slice(bodyOffset);
  const statements =
    opts?.markers === false ? [] : parseStatements(body, format, { offset: bodyOffset, line: bodyLine });
  if (statements.length > MAX_MARKERS_PER_PAGE) {
    findings.push(
      finding(
        "marker-invalid",
        `more than ${String(MAX_MARKERS_PER_PAGE)} markers on one page (${String(statements.length)}); the rest are not read`,
        { line: statements[MAX_MARKERS_PER_PAGE]?.line },
      ),
    );
  }

  for (const statement of statements.slice(0, MAX_MARKERS_PER_PAGE)) {
    const { payload } = statement;
    if (payload.kind === "bad") {
      findings.push(
        finding(
          "marker-invalid",
          payload.json === true ? MARKER_JSON : `invalid marker: ${payload.reason}`,
          { line: statement.line },
        ),
      );
      continue;
    }
    // Each named id reports on its own: an orphan is a well-formed id with a
    // missing entry, so each one is its own subject and its own fix. A
    // malformed marker is one line and one fix, and was handled above.
    // The entries this marker actually anchors. An id the marker repeats is
    // reported and left to the marker that won it, so it never lands here.
    const anchored: PageCitation[] = [];
    for (const id of payload.ids) {
      const target = byId.get(id);
      if (target === undefined) {
        findings.push(
          finding("marker-orphan", `no entry has id "${id}". Fix the marker's id, or add the entry with manni cite add.`, {
            line: statement.line,
            id,
          }),
        );
        continue;
      }
      const first = markedAt.get(target);
      if (first !== undefined) {
        findings.push(
          finding(
            "marker-repeated",
            `${id} is named by markers at lines ${String(first)} and ${String(statement.line)}; the first anchors it. Remove ${id} from the marker at line ${String(statement.line)}.`,
            {
              line: statement.line,
              id,
              index: target.origin.index,
              src: spellSource(target.citation.source),
            },
          ),
        );
        continue;
      }
      markedAt.set(target, statement.line);
      target.marker = statement;
      anchored.push(target);
    }
    // A quote entry anchors the next fenced block and a plain one anchors the
    // paragraph, so a list that mixes them would mean two spans on one line,
    // and the page would not say which id got which.
    const quoted = anchored.find((entry) => entry.citation.quote === true);
    const plain = anchored.find((entry) => entry.citation.quote !== true);
    if (quoted !== undefined && plain !== undefined) {
      const mixed: FindingExtra = {
        line: statement.line,
        index: quoted.origin.index,
        src: spellSource(quoted.citation.source),
      };
      if (quoted.citation.id !== undefined) mixed.id = quoted.citation.id;
      findings.push(
        finding(
          "anchor-invalid",
          named(
            quoted.citation.id,
            "a quote entry shares a marker with a non-quote entry. Give the quote its own marker.",
          ),
          mixed,
        ),
      );
    }
  }

  // Anchors: exactly one way in, and a quote needs one of them.
  for (const entry of citations) {
    const { citation, origin, marker } = entry;
    const subject: FindingExtra = { index: origin.index, src: spellSource(citation.source) };
    if (citation.id !== undefined) subject.id = citation.id;
    if (origin.line !== undefined) subject.line = origin.line;
    if (origin.kind === "manifest") subject.file = origin.file;

    if (citation.claim?.pointer !== undefined) {
      // A pointer places the claim in the metadata, so a marker or a quote,
      // which both anchor body text, cannot work beside it (proposal 0108).
      if (marker !== undefined) {
        const onPage: FindingExtra = { index: origin.index, line: marker.line, src: subject.src };
        if (citation.id !== undefined) onPage.id = citation.id;
        findings.push(
          finding("anchor-invalid", `${citation.id ?? "the entry"} has a claim pointer and a marker. Keep one.`, onPage),
        );
      } else if (citation.quote === true) {
        findings.push(
          finding(
            "anchor-invalid",
            named(citation.id, "a quote's claim is a fenced block, so it takes claim.lines, not claim.pointer."),
            subject,
          ),
        );
      }
      continue;
    }
    if (citation.claim?.lines !== undefined && marker !== undefined) {
      // A marker names an id, so an entry with both always has one. The
      // finding sits on the marker, which is the half a reader can see.
      const onPage: FindingExtra = { index: origin.index, line: marker.line, src: subject.src };
      if (citation.id !== undefined) onPage.id = citation.id;
      findings.push(
        finding(
          "anchor-invalid",
          `${citation.id ?? "the entry"} has claim lines and a marker. Keep one.`,
          onPage,
        ),
      );
      continue;
    }
    if (citation.quote === true && citation.claim?.lines === undefined && marker === undefined) {
      findings.push(
        finding(
          "anchor-invalid",
          named(citation.id, "quote needs a claim or a marker. Add claim.lines over the block, or a marker above it."),
          subject,
        ),
      );
    }
  }

  return {
    file,
    format,
    content,
    bodyOffset,
    bodyLine,
    citations,
    statements,
    findings: findings.sort(byLine),
    metadata: extracted,
    record,
  };
}
