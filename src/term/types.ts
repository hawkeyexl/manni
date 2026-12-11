/**
 * The term tool's contract (proposal 0052). Every reader produces a `Term`,
 * every writer consumes one, and `check` and `lint` work on a `TermSet`. So a
 * new construct is one reader and one writer, and nothing after reading
 * changes, the same rule `MetadataExtractor` keeps for metadata.
 *
 * A term's record keeps the vocabulary's own kebab-case spelling
 * (`alt-labels`, `scope-note`), because it is the same record a page carries
 * and the one `term list -f json` prints. docevals keeps its eval entries in
 * frontmatter spelling for the same reason.
 */
import type { CollectionConfig } from "../shared/collections.js";
import type { ConfigFile } from "../shared/config-file.js";
import type { ConditionExpression } from "../shared/flare/index.js";
import type { Guidance } from "../shared/guidance.js";
import type { Severity } from "../shared/severity.js";
import type { ToolsConfig } from "../shared/tools.js";

// ---------------------------------------------------------------------------
// The record

/**
 * The root fields of `manni:terminology:1.2.0`: the ten 1.0.0 fields in the
 * order the reference lists them, then `notation` and the five match keys
 * (proposal 0086), then the TBX data categories (proposal 0084), then the
 * three blocks.
 */
export const TERM_FIELDS = [
  "label",
  "definition",
  "abstract",
  "alt-labels",
  "hidden-labels",
  "broader",
  "narrower",
  "related-terms",
  "see",
  "scope-note",
  "notation",
  "exact-matches",
  "close-matches",
  "broad-matches",
  "narrow-matches",
  "related-matches",
  "subject-field",
  "contexts",
  "notes",
  "sources",
  "customer-subsets",
  "project-subsets",
  "casing-exempt-scopes",
  "cross-references",
  "external-cross-references",
  "graphics",
  "transactions",
  "tbx-elements",
  "concept-entry",
  "designations",
  "tbx-markup",
] as const;
export type TermField = (typeof TERM_FIELDS)[number];

/** The fields that hold a list of labels. The vocabulary accepts a string or a list; a reader always yields a list. */
export const TERM_LIST_FIELDS = [
  "alt-labels",
  "hidden-labels",
  "broader",
  "narrower",
  "related-terms",
] as const satisfies readonly TermField[];
export type TermListField = (typeof TERM_LIST_FIELDS)[number];

/**
 * The mapping fields, in the order a finding names them: each holds the IRIs
 * of concepts in other vocabularies. The vocabulary accepts an IRI or a list;
 * a reader always yields a list.
 */
export const TERM_MATCH_FIELDS = [
  "exact-matches",
  "close-matches",
  "broad-matches",
  "narrow-matches",
  "related-matches",
] as const satisfies readonly TermField[];
export type TermMatchField = (typeof TERM_MATCH_FIELDS)[number];

/**
 * The aux fields: valid at the root (language level), in `concept-entry`
 * (concept level) and in a `designations` item (term level). The level of a
 * value is where it sits.
 */
export const TERM_AUX_FIELDS = [
  "definition",
  "subject-field",
  "contexts",
  "notes",
  "sources",
  "customer-subsets",
  "project-subsets",
  "casing-exempt-scopes",
  "cross-references",
  "external-cross-references",
  "graphics",
  "transactions",
  "tbx-elements",
] as const satisfies readonly TermField[];
export type TermAuxField = (typeof TERM_AUX_FIELDS)[number];

/** The term-level keys, valid only in a `designations` item, beside its `term`. Each holds one string. */
export const TERM_DESIGNATION_FIELDS = [
  "administrative-status",
  "part-of-speech",
  "grammatical-gender",
  "grammatical-number",
  "term-type",
  "term-location",
  "geographical-usage",
  "register",
  "reading",
  "reading-note",
  "casing",
] as const;
export type TermDesignationField = (typeof TERM_DESIGNATION_FIELDS)[number];

/** A `cross-references`, `external-cross-references` or `graphics` item. A bare string reads as its target. */
export interface TermLink {
  target: string;
  text?: string;
}

/** A `transactions` item. `date` is kept as written. */
export interface TermTransaction {
  type: string;
  date?: string;
  responsibility?: string;
}

/** The aux fields, as every level holds them. A list field is a non-empty list, or absent. */
export interface TermAuxRecord {
  definition?: string;
  "subject-field"?: string;
  contexts?: string[];
  notes?: string[];
  sources?: string[];
  "customer-subsets"?: string[];
  "project-subsets"?: string[];
  /** Vale scopes the term's casing rules skip, such as `heading`. */
  "casing-exempt-scopes"?: string[];
  "cross-references"?: TermLink[];
  "external-cross-references"?: TermLink[];
  graphics?: TermLink[];
  transactions?: TermTransaction[];
  /** Elements no named field maps, as XML strings in source order. */
  "tbx-elements"?: string[];
}

/** A `designations` item: one of the term's labels, with what is said about that designation alone. */
export interface TermDesignation extends TermAuxRecord {
  /** The label, alt-label or hidden-label the item describes. */
  term: string;
  "administrative-status"?: string;
  "part-of-speech"?: string;
  "grammatical-gender"?: string;
  "grammatical-number"?: string;
  "term-type"?: string;
  "term-location"?: string;
  "geographical-usage"?: string;
  register?: string;
  reading?: string;
  "reading-note"?: string;
  /** Notes for the translator. A list, and term level only: TBX-Linguist makes it a termNote. */
  "transfer-comments"?: string[];
  /** How a casing rule holds the designation: `exact`, or `sentence-start` to allow a capital first letter. */
  casing?: string;
  /** Phrases holding the designation in which it is correct. A list, and term level only. */
  "allowed-phrases"?: string[];
}

/**
 * One term's fields, as the vocabulary names them.
 *
 * Normalized by every reader: a list field is a non-empty array of non-empty
 * strings, or absent. A string field is a non-empty string, or absent. An
 * empty value is never carried, so two sets read from different constructs
 * compare equal when they say the same thing. `definition` is required by the
 * vocabulary but absent here when a construct cannot hold one: an HTML `<dfn>`
 * names a term without defining it.
 */
export interface TermRecord extends TermAuxRecord {
  label: string;
  abstract?: string;
  "alt-labels"?: string[];
  "hidden-labels"?: string[];
  broader?: string[];
  narrower?: string[];
  "related-terms"?: string[];
  see?: string;
  "scope-note"?: string;
  /** A code that identifies the concept in another system. */
  notation?: string;
  "exact-matches"?: string[];
  "close-matches"?: string[];
  "broad-matches"?: string[];
  "narrow-matches"?: string[];
  "related-matches"?: string[];
  /** Concept level: what every language's term of this id says. */
  "concept-entry"?: TermAuxRecord;
  /** Per-designation detail, in source order. */
  designations?: TermDesignation[];
  /** The marked-up form of any value whose text it matches, as inline XML. */
  "tbx-markup"?: string[];
}

/** Every construct a term is read from. Each has exactly one reader. */
export const TERM_CONSTRUCTS = [
  /** The metadata channel of a one-term file, in any of the six formats. */
  "page",
  /** A YAML or JSON file listed under `term.manifests`. */
  "manifest",
  "dita-glossentry",
  "dita-glossgroup",
  "docbook-glossary",
  "html-dl",
  "html-dfn",
  /** Markdown and MDX. */
  "markdown-deflist",
  "asciidoc-glossary",
  "rst-glossary",
  /** One `termEntry` (TBX v2) or `conceptEntry` (TBX v3): a term per language it holds. */
  "tbx-entry",
  /** One `skos:Concept` in Turtle or JSON-LD: a term per language its `skos:prefLabel` holds. */
  "skos",
  /** One `GlossaryEntry` in a MadCap Flare `.flglo`. */
  "flare-glossary",
] as const;
export type TermConstruct = (typeof TERM_CONSTRUCTS)[number];

/** Where a term was read from, precisely enough to report on it and to write it back. */
export interface TermLocation {
  /** The file as the user would name it: posix, relative to where it was resolved. `<stdin>` for stdin. */
  file: string;
  /** Absolute path. Absent for stdin, which has nowhere to write back to. */
  path?: string;
  construct: TermConstruct;
  /** 1-based line the entry starts on. */
  line: number;
  /**
   * 1-based line of each field the reader could place. A lint finding sits on
   * its field's line; a field with no entry here sits on `line`.
   */
  fieldLines: Partial<Record<TermField, number>>;
  /**
   * The entry's UTF-16 offsets in the file's content, `[start, end)`, for a
   * body construct that is written back in place. Absent for `page` and
   * `manifest`, which are written through their own channel.
   */
  span?: { start: number; end: number };
}

export interface Term {
  /**
   * The term's identity: the record's `id` where it has one, else the
   * construct's own identifier (`<dt id>`, `xml:id`, a DITA topic `@id`), else
   * the GitHub slug of `label`.
   */
  id: string;
  record: TermRecord;
  /** `language` from the file's metadata, or from a manifest entry, when it carries one. */
  language?: string;
  location: TermLocation;
}

// ---------------------------------------------------------------------------
// Reading

/** One loaded file, as every reader sees it. */
export interface TermInput {
  content: string;
  /** As `TermLocation.file`. */
  file: string;
  /** As `TermLocation.path`. */
  path?: string;
  /** The extractor that read the file (`markdown`, `mdx`, `asciidoc`, `rst`, `html`, `xml`), or `manifest`, `tbx`, `skos` or `flare-glossary`. */
  format: string;
  /** The file's extracted metadata. `{}` for a manifest, which has none. */
  metadata: Record<string, unknown>;
  /** The extractor's JSON-Pointer line lookup for `metadata`. */
  lineFor: (pointer: string) => number | undefined;
  /**
   * The condition expression of the Flare target the file's project builds,
   * for a Flare glossary. Absent with no project, no target or no expression,
   * and then every entry is read.
   */
  conditions?: ConditionExpression;
}

export interface TermReadResult {
  terms: Term[];
  /**
   * An entry the reader skipped, and why, said once per entry: a `<dt>` with no
   * term text, a glossentry with no `<glossterm>`. Reported as a notice, not a
   * finding, because no rule governs a construct manni could not read.
   */
  notices: string[];
}

/**
 * The read seam for one construct, and its in-place write where it has one.
 * Writability is derived from `apply` being present, as it is for an extractor.
 */
export interface TermReader {
  construct: TermConstruct;
  /** What `term formats` prints for it: `page`, `definition list`, `DITA glossentry`. */
  label: string;
  /** The `TermInput.format` values this construct appears in. */
  formats: readonly string[];
  /**
   * Every entry this construct holds in one file. `{ terms: [], notices: [] }`
   * when the file holds none, which is most files: the loader offers every file
   * of a matching format to every reader. Throws `TermError` only for a file
   * the construct claims and cannot parse.
   */
  read(this: void, input: TermInput): TermReadResult;
  /**
   * Rewrite this construct's entries in `input.content` from `terms`, which are
   * the terms this reader read from the same file, possibly edited. Returns the
   * new content. Absent for a construct that is not written in place. A
   * construct that writes a value once for terms that each carry it pushes
   * onto `conflicts` every field the terms disagree on, keeping the first's.
   */
  apply?(this: void, input: TermInput, terms: readonly Term[], conflicts?: MergeConflict[]): string;
}

// ---------------------------------------------------------------------------
// Writing

/** Every `term write -f` value. */
export const TERM_WRITE_FORMATS = [
  "markdown",
  "mdx",
  "asciidoc",
  "rst",
  "html",
  "dita",
  "docbook",
  "tbx",
  "tbx3",
  "skos",
  "skos-ttl",
  "csv",
  "json",
  "vale",
] as const;
export type TermWriteFormat = (typeof TERM_WRITE_FORMATS)[number];

/** The path decides the shape: a directory gets one file per term, a file gets every term. */
export type TermShape = "file" | "directory";

export interface TermTarget {
  /** Absolute. */
  path: string;
  shape: TermShape;
}

export interface TermRenderContext {
  /**
   * The files already under the target, absolute path to content. A writer that
   * owns a directory reads it: the Vale writer finds its own marked files to
   * remove, and refuses to replace a file it did not write.
   */
  existing: ReadonlyMap<string, string>;
}

export interface RenderedFile {
  /** Absolute. */
  path: string;
  content: string;
}

export interface DroppedField {
  id: string;
  field: TermField;
}

/** A field the terms sharing an id disagree on, where a render that joins them on id kept the first term's value. */
export interface MergeConflict {
  id: string;
  /** The record key, dotted below the root: `broader`, `concept-entry.subject-field`. */
  field: string;
}

/** A term a construct holding one language left out, with its own language. */
export interface OtherLanguageTerm {
  id: string;
  language: string;
}

export interface TermRender {
  files: RenderedFile[];
  /** Absolute paths the render owns and no longer produces. */
  removals: string[];
  /** Fields the target construct cannot hold, per term written. */
  dropped: DroppedField[];
  /**
   * Ids of the terms left out, in set order, because the target construct's
   * reader could not read them back: a definition list entry with no
   * definition. `[]` when every term was written.
   */
  skipped: string[];
  /**
   * Set when the target construct holds one language and the set holds more:
   * the language written, the first term's, and the terms left out, in set
   * order.
   */
  otherLanguages?: { written: string; terms: OtherLanguageTerm[] };
  /** Set when a render joins terms on id and they disagree on a field the joined entry holds once. */
  conflicts?: MergeConflict[];
  /**
   * The TBX files, as their terms name them, whose header the render did not
   * carry. Set by a TBX render; for any other, every TBX file a term came
   * from.
   */
  droppedHeaders?: string[];
}

/**
 * The render seam for one `-f` value. Pure: it computes files and never touches
 * the disk, so `--dry-run` and `--check` run the same code as a write.
 */
export interface TermWriter {
  format: TermWriteFormat;
  /** The shapes this format is written in. `tbx` is a file only; `vale` is a directory only. */
  shapes: readonly TermShape[];
  /** The fields a render in `shape` keeps. Everything else lands in `dropped`. */
  holds(this: void, shape: TermShape): readonly TermField[];
  /** Throws `TermError` for a target it refuses, such as a Vale style it did not write. */
  render(this: void, terms: readonly Term[], target: TermTarget, context: TermRenderContext): TermRender;
}

// ---------------------------------------------------------------------------
// The set

/** A page's claim that it is about a term: one value of `concepts:` or `graph.concepts`. */
export interface TermReference {
  file: string;
  line?: number;
  label: string;
  /** The field it was read from, dotted. `concepts` when absent. */
  field?: string;
  /** The page's `language`, which a label resolves in first. */
  language?: string;
}

/** A page's `graph:` block, as far as the concept hierarchy reads it. */
export interface TermBlock {
  file: string;
  /** The line of `graph:`. */
  line?: number;
  language?: string;
  /** The block's `label`: the concept the page is about. */
  label: string;
  /** One per value of `broader`, `narrower` and `related-concepts`, on its field's line. */
  edges: { field: "broader" | "narrower" | "related-concepts"; value: string; line?: number }[];
  /** The block's `alt-labels`, when it has any. */
  altLabels?: string[];
  /** The block's `definition`, when it has one. */
  definition?: string;
}

export interface TermSet {
  terms: Term[];
  /** Every `concepts:` and `graph.concepts` value in every file the run loaded. */
  references: TermReference[];
  /** Every labelled `graph:` block in every file the run loaded. */
  blocks: TermBlock[];
  /** Every `keywords:` value on every page the run loaded but a term page, `field` `keywords`. */
  keywords?: TermReference[];
  /** Readers' notices, in load order. */
  notices: string[];
}

// ---------------------------------------------------------------------------
// Findings

/** Every rule `term check` reports, stated once. The default severities derive from this order. */
export const TERM_RULES = [
  "undefined-term",
  "duplicate-id",
  "label-collision",
  "alt-label-collision",
  "label-overlap",
  "dangling-reference",
  "broader-cycle",
  "see-not-empty",
  "missing-definition",
  "conflicting-matches",
  "asymmetric-hierarchy",
  "asymmetric-related",
  "related-in-hierarchy",
  "alt-label-reference",
  "ambiguous-alt-label",
  "deprecated-label",
  "abstract-too-long",
  "unused-term",
  "hierarchy-outside-termbase",
  "related-siblings",
  "orphan-term",
  "keyword-candidate",
] as const;
export type TermRule = (typeof TERM_RULES)[number];

/** A rule's level: the family scale plus `off`, which drops the rule's findings. */
export type TermSeverity = Severity | "off";

/** Vale's own severity scale, kept beside the family's on a lint finding. */
export type ValeSeverity = "error" | "warning" | "suggestion";

export interface TermFinding {
  /** `manni:term/<rule>` from `check`; `manni:term/prose/<Style.Rule>` from `lint`. */
  ruleId: string;
  severity: Severity;
  /** What happened, then what to do about it. */
  message: string;
  /**
   * A `check` finding's message as 4.13 spelled it, before any advice. The
   * baseline fingerprint reads it, so rewording the advice moves no
   * baseline. Absent when the message is the whole of it. Never printed.
   */
  key?: string;
  /** The rule behind the finding: what it means, and where to read more. */
  guidance?: Guidance | null;
  file: string;
  line?: number;
  /** The entry the finding is about, when it is about one. */
  id?: string;
  /** Set on a `check` finding. */
  rule?: TermRule;
  /** Set on a `lint` finding: the tool that raised it. */
  tool?: "vale";
  /** Set on a `lint` finding: the tool's own rule name, `Direct.Length`. */
  check?: string;
  /** Set on a `lint` finding: the tool's own severity, before the fold. */
  toolSeverity?: ValeSeverity;
  /**
   * The field the finding concerns: on a `lint` finding, the field the prose
   * came from; on a `check` finding, the field that breaks the rule. Absent
   * for a finding about a whole entry (`duplicate-id`, `unused-term`) or about
   * a page (`undefined-term`).
   */
  field?: TermField;
}

// ---------------------------------------------------------------------------
// Config

/** The `term:` section. Every key is optional; a docset with none needs no section. */
export interface TermConfig {
  manifests?: string[];
  abstractMaxLength?: number;
  baseline?: string;
  severity?: Partial<Record<TermRule, TermSeverity>>;
  allowEmpty?: boolean;
  respectGitignore?: boolean;
  /** `term.provider`: the provider `term fill` drafts with. */
  provider?: string;
  /** `term.model`. */
  model?: string;
  fill?: TermFillConfig;
}

/** `term.fill`. */
export interface TermFillConfig {
  /** Where new term pages go, as written: resolved from the config directory. */
  out?: string;
  confidenceThreshold?: number;
  /** Inference calls per run; `null` is unbounded. */
  maxTurns?: number | null;
  cacheDir?: string;
  crawl?: { minPages?: number };
}

export interface LoadedTermConfig {
  config: TermConfig;
  path: string;
  dir: string;
  /** The file as the user would name it, for messages. */
  source: string;
  collections: CollectionConfig[];
  tools: ToolsConfig;
}

/** One `term.manifests` entry. */
export interface TermManifest {
  /** Absolute, resolved against the config directory. */
  path: string;
  /** As the config spells it, for messages. */
  written: string;
}

/** What every command core resolves before touching a file. */
export interface TermRun {
  config: TermConfig | null;
  /** The positional inputs, or the selected collections' `paths:` in declaration order. */
  inputs: string[];
  /** Directory `inputs` resolve from: cwd for positional inputs, the config directory for collections. */
  base: string;
  collections: CollectionConfig[];
  fromCollections: boolean;
  /** The `term.manifests` files, in the order the config lists them. */
  manifests: TermManifest[];
  /** The family `tools:`. `{}` when no config governs the run. */
  tools: ToolsConfig;
  configDir?: string;
  configPath?: string;
  configSource?: string;
  configFile?: ConfigFile;
}
