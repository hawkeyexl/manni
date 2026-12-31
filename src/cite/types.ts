/**
 * The citation tool's types. Proposal 0044 is the record, and stress test 25
 * the shape: an entry has two ends, `claim` and `source`, each a line range
 * and a hash, and a check classifies both with one set of rules.
 *
 * Vocabulary: a page's `citations` live in its frontmatter, or in a manifest
 * a collection declares (handed in through `CheckPageOptions.citations`). A
 * body marker, `cite <id>` in the format's comment syntax, is the other way
 * to anchor an entry's claim.
 */
import type { ExtractedMetadata, ValidationResult } from "../meta/index.js";
import type { ClassifyOptions } from "./core/classify.js";
import type { CollectionConfig } from "../shared/collections.js";
import type { ConfigFile } from "../shared/config-file.js";
import type { Systems } from "./core/systems.js";
import type { KeySource } from "../shared/encryption-key.js";
import type { LineSpec, PageLines } from "../shared/pin.js";
import type { Guidance } from "../shared/guidance.js";
import type { Confirm } from "../shared/prompt.js";
import type { Severity } from "../shared/severity.js";
import type { InlineStatement } from "../shared/statements.js";

/** A parsed `<src>` or `source`: a path or `~` ciphertext, and an optional line range. */
export interface SourceRange {
  /** The checkout `path` is in, by its `cite.repos` name; absent for the root. */
  repo?: string;
  /** Checkout-relative posix path, or the `~` ciphertext when `encrypted`. */
  path: string;
  /** `true` when `path` is an encrypted source (`~` and 82+ base64url characters) rather than a path. */
  encrypted: boolean;
  /** 1-based, inclusive. Both absent for a whole-file citation. */
  start?: number;
  end?: number;
}

// The line shapes are the shared pin engine's, re-exported so cite's imports and its namespace keep them.
export type { LineSpec, PageLines };

/** The page text, or the metadata value, a citation supports. */
export interface CitationClaim {
  /** Body lines: counted from the first line after the frontmatter. Absent when a marker anchors the entry, or `pointer` places the claim. */
  lines?: LineSpec;
  /**
   * A JSON Pointer to one value in the page's own metadata, on a strategy
   * record only (proposal 0108). Never set beside `lines`.
   */
  pointer?: string;
  /**
   * `sha256-<64 hex>` over the claimed lines, or over the value's RFC 8785
   * JSON. Or `hmac-sha256-<64 hex>` over the lines, where the author asked for
   * an encrypted hash (proposal 0138).
   */
  integrity: string;
}

/** The lines a claim rests on. */
export interface CitationSource {
  /** The checkout `file` is in, by its `cite.repos` name; absent for the root. */
  repo?: string;
  /** Checkout-relative posix path, or `~` and the path encrypted with the family key. */
  file: string;
  /** File lines. Absent pins the whole file. */
  lines?: LineSpec;
  /** `sha256-<64 hex>`, or `hmac-sha256-<64 hex>` exactly when `file` is encrypted. */
  integrity: string;
  /** The git commit hash the pin was taken at: 7 to 64 lowercase hex. */
  "commit-sha"?: string;
}

/** One entry of `citations`, as the schema (`manni:citations:1.4.0`) spells it. */
export interface Citation {
  id?: string;
  claim?: CitationClaim;
  source: CitationSource;
  quote?: boolean;
}

/** Where an entry is kept: the page's frontmatter, or a manifest a collection declares. */
export type OriginKind = "frontmatter" | "manifest";

/** Where an entry sits. */
export interface CitationOrigin {
  kind: OriginKind;
  /** The file the entry sits in: the page for frontmatter, the manifest otherwise. */
  file: string;
  /** Line of the entry in that file. */
  line?: number;
  /** Index in the page's `citations` list. */
  index: number;
}

/**
 * One entry handed to `checkCitations` from outside the page, already merged
 * from a manifest. `entry` is the raw value and is validated as a frontmatter
 * entry is; its index is its position in the list.
 */
export interface CitationInput {
  entry: unknown;
  origin: { kind: OriginKind; file: string; line?: number };
}

/** How a citation's claim is anchored: by its lines, by a body marker, or not at all. */
export type CitationAnchor = "claim" | "marker" | null;

export type SourceStatus =
  | "current"
  | "moved"
  | "moved-ambiguous"
  | "changed"
  | "missing"
  | "never-true"
  | "skipped";

export type ClaimStatus =
  | "current"
  | "moved"
  | "moved-ambiguous"
  | "reanchored"
  | "changed"
  /**
   * A pointer claim whose value is gone, or holds another entry's value
   * (proposal 0108). Or a claim with an encrypted hash and no key to check it.
   */
  | "missing"
  | "skipped";

/** Where a misplaced marker is, and where it belongs (proposal 0054). */
export interface MisplacedMarkerReport {
  /** The paragraph the marker's run splits, in file lines. */
  unit: string;
  /** The file line the marker takes once its run has moved. */
  to: number;
}

/** The marker that anchors a citation: its line, and its misplacement when it has one. */
export interface MarkerEnd {
  /** File line of the marker. */
  line: number;
  /** Present only when the marker line sits inside a paragraph. */
  misplaced?: MisplacedMarkerReport;
}

/**
 * Why a source could not be read: not a tracked file in its checkout, an
 * encrypted source with no key to decrypt it, one that does not decrypt under
 * the key there is, a tracked file that could not be read, or a `source.repo`
 * no `cite.repos` or `--repo` declares.
 */
export type MissingReason = "untracked" | "no-key" | "undecryptable" | "unreadable" | "unknown-repo" | "not-found";

/**
 * Every rule a finding can carry, stated once. The union and the default
 * severity table are derived from this array so the three cannot disagree.
 */
export const CITE_RULES = [
  "source-moved",
  "source-moved-ambiguous",
  "source-changed",
  "source-never-true",
  "source-missing",
  "claim-moved",
  "claim-moved-ambiguous",
  "claim-reanchored",
  "claim-changed",
  "claim-missing",
  "marker-orphan",
  "marker-invalid",
  "marker-repeated",
  "marker-misplaced",
  "anchor-invalid",
  "entry-invalid",
  "quote-drift",
] as const;
export type CiteRule = (typeof CITE_RULES)[number];

/**
 * A rule's level: the family scale (`src/shared/severity.ts`) plus `off`,
 * which drops the rule's findings altogether.
 */
export type CiteSeverity = Severity | "off";

/** The claim end of a classified citation. Line specs are `"L"` or `"L1-L2"`. */
export interface ClaimEnd {
  /** For `changed` with no baseline: a version of the page was there and could not be read. Pretty-only. */
  unreadableHistory?: boolean;
  /** The entry's body lines. Absent when a marker anchors the claim, or a pointer places it. */
  lines?: string;
  /** A pointer claim's recorded pointer (proposal 0108). Its `fileLines` is the value's line. */
  pointer?: string;
  /** For a pointer claim that `moved`: where the value is now. */
  newPointer?: string;
  /** Where the claim is judged, in file lines: the recorded lines, or what the marker anchors. */
  fileLines?: string;
  status: ClaimStatus;
  /** Why a body claim is `missing`: its hash is encrypted, and there is no key. */
  missingReason?: "no-key" | "not-found";
  /** For a page its system does not have: the sentence that says so. Pretty-only. */
  notThere?: string;
  /** For `moved`: the new body lines. */
  newLines?: string;
  /** For `moved-ambiguous`: every candidate, in body lines, or as pointers for a pointer claim. */
  candidates?: string[];
  /** For `moved`: the new file lines. Pretty-only. */
  newFileLines?: string;
  /** For `moved-ambiguous`: every candidate, in file lines. Pretty-only. */
  candidateFileLines?: string[];
  /** For `changed`: the page lines at the claim now, for `--show-diff`. Pretty-only. */
  text?: string[];
  /**
   * For `changed` and `reanchored`: the baseline, the newest commit whose
   * page held the pin. Derived from the page's history, never stored (0053).
   */
  commitSha?: string;
  /** In place of `commitSha` for a page another system holds: the version that last held the pin (0138). */
  baselineVersion?: string;
  /** How many versions were read when none held the pin and older ones remain. Pretty-only. */
  versionsRead?: number;
  /** For `changed`: `false` when the walk hit a shallow boundary or its cap. */
  historyAvailable?: boolean;
  /** Subjects of the commits that touched the page since the baseline. Pretty-only. */
  commitsSince?: string[];
  /** Unified diff of the claim's lines since the baseline. Pretty-only, `--show-diff`. */
  diff?: string;
  /**
   * The claim's lines as they were at the baseline. Never serialized: it is
   * what `update --accept` reads to tell an edit from a replacement.
   */
  baselineText?: string[];
}

/** The source end of a classified citation. */
export interface SourceEnd {
  /** `file` and `lines` as the entry spells them: `path`, `path:L`, `path:L1-L2`, the ciphertext for `path`, after `repo:` for a repo entry. */
  src: string;
  /** The checkout the source is in, by its `cite.repos` name; absent for the root. */
  repo?: string;
  status: SourceStatus;
  /**
   * The path an encrypted source decrypted to. Never printed except by the
   * pretty reporter under `--reveal`; never serialized to a machine format.
   */
  resolvedPath?: string;
  /**
   * The path a moved encrypted source's `newSrc` decrypts to. Printed only by
   * the pretty reporter under `--reveal`; never serialized to a machine format.
   */
  resolvedNewPath?: string;
  /** For `missing`: why the source could not be read. Composes the message, which never names a path. */
  missingReason?: MissingReason;
  /**
   * For `moved`: the new file lines. For `changed`: the span the pinned
   * range's old first and last lines now cover, when each sits exactly once
   * and in order (proposal 0055).
   */
  newLines?: string;
  /**
   * For `moved`: the new `src`, spelled as the entry spells sources. It names
   * another file when the pin followed its text across one, and carries the
   * new path encrypted for an encrypted source.
   */
  newSrc?: string;
  /** For `moved-ambiguous`: every candidate `src`. */
  candidates?: string[];
  /** The entry's recorded `commit-sha`: a hint, where the pin was minted (0097). */
  commitSha?: string;
  /**
   * The full hash the verdict was read against: the recorded commit when it
   * is an ancestor of HEAD and holds the pin, else the newest commit in the
   * source's history that does. Derived, never stored (0097).
   */
  baselineSha?: string;
  /** In place of `baselineSha` for a page another system holds: the version that last held the pin (0138). */
  baselineVersion?: string;
  /** How many versions were read when none held the pin and older ones remain. Pretty-only. */
  versionsRead?: number;
  /** For a page its system does not have: the sentence that says so. Pretty-only. */
  notThere?: string;
  /** For a `never-true` pin on a page another system holds: its name. Pretty-only. */
  page?: string;
  /** For `changed`: `false` when the walk hit a shallow boundary or its cap. */
  historyAvailable?: boolean;
  /** Subjects of commits touching the path since the baseline. Pretty-only. */
  commitsSince?: string[];
  /** Unified diff of the path since the baseline. Pretty-only, `--show-diff`. */
  diff?: string;
  /** The move search hit its byte budget before covering the file. */
  truncatedSearch?: boolean;
  /**
   * The truncation happened across the files a commit touched rather than
   * inside one file, which is the other half of the notice a run raises. Never
   * serialized: `truncatedSearch` stays the one boolean the output carries.
   */
  truncatedAcross?: boolean;
}

/** One classified citation: both ends, and how it is anchored. */
export interface CitationResult {
  citation: Citation;
  origin: CitationOrigin;
  anchor: CitationAnchor;
  /** File line of the marker that names the entry, when one does. */
  markerLine?: number;
  /**
   * File line the citation anchors to now: the claim's first line, or the
   * first line of the text a marker anchors. Where its findings sit.
   */
  anchorLine?: number;
  /** The marker that names the entry, when one does, and its misplacement. */
  marker?: MarkerEnd;
  /** `null` for an entry with no `claim`: a bare pin, or a marker with no drift check. */
  claim: ClaimEnd | null;
  source: SourceEnd;
}

export interface CitationFinding {
  rule: CiteRule;
  /** `manni:cite/<rule>`. */
  ruleId: string;
  /** On the family scale: an `error` fails the file; a `warning` or a `notice` is reported and never does. */
  severity: Severity;
  message: string;
  /** Line the finding anchors to: in the page, or in `file` when that is set. */
  line?: number;
  /** The manifest, when the finding sits there rather than on the page. */
  file?: string;
  id?: string;
  /** The source, spelled as the entry spells it. */
  src?: string;
  newSrc?: string;
  /** Index in the page's `citations` for a finding about one entry. */
  index?: number;
  /** The rule behind the finding: what it means, and its section of the fix page. */
  guidance?: Guidance | null;
}

/** A page another system holds, or a file a reader's command read, as a run read it (proposal 0138). */
export interface SystemPageState {
  /** Its text, one line per block. Empty when it was not read. */
  content: string;
  title?: string;
  url?: string;
  version?: string;
  /** Why there is no text: the run is offline, or the system has no such page. */
  unread?: "offline" | "not-found";
  /** The environment variable the token came from, for the message. */
  tokenEnv?: string;
  /** Its earlier versions, in the shape the history walk reads commits in. */
  history?: GitClient;
  /** The reader whose command printed it, which has no earlier versions to give. */
  reader?: string;
}

/** A system manni reads itself: where its pages are, and what each one says. */
export interface SystemReader {
  /** The environment variable the token comes from. */
  tokenEnv?: string;
  /** The page, or undefined when it is not there, or is not there for this token. */
  page(id: string): Promise<{ text: string; title: string; url: string; version?: string } | undefined>;
  /** The page's versions, in the shape the history walk reads commits in. Absent where there are none to read. */
  history?(id: string): GitClient;
  /** The id `input` names, null for an address of the system that names no page, undefined for anything else. */
  idOf(input: string): string | null | undefined;
}

export interface PageCitationReport {
  file: string;
  /** A page another system holds: its title, address and version there (0138). */
  title?: string;
  url?: string;
  version?: string;
  format: string;
  citations: CitationResult[];
  findings: CitationFinding[];
  /** Run-level advice, said once per run by the caller: shallow clone, root fallback. */
  notices: string[];
}

/**
 * What `showFile` answers: the text, or why it could not. `unreadable` is a
 * file that is there and is not what its extension says, such as the pointer
 * Git LFS commits in place of a Word document. It tells nothing about a pin.
 */
export type ShownFile = { text: string } | { missing: "commit" | "path" | "unreadable" };

/** One commit that touched a path. */
export interface PageCommit {
  /** The full hash. */
  sha: string;
  subject: string;
}

/**
 * What `pageCommits` answers: the commits that touched a path, newest first.
 * `shallow` is a repository whose oldest commit may have an unfetched parent,
 * and `truncated` a list the cap cut short. Either means a walk that exhausts
 * the list cannot say the pin never held.
 */
export interface PageHistory {
  commits: PageCommit[];
  shallow: boolean;
  truncated: boolean;
}

/**
 * A thin git client over `execFile("git", …)`, memoized per call shape so a
 * page with a thousand citations against one path runs one `git show`.
 */
export interface GitClient {
  available(): Promise<boolean>;
  head(): Promise<string | null>;
  /** Tracked files, posix, relative to the root. */
  lsFiles(): Promise<string[]>;
  showFile(commit: string, path: string): Promise<ShownFile>;
  subjectsSince(commit: string, path: string): Promise<string[]>;
  diffSince(commit: string, path: string): Promise<string>;
  /**
   * Paths whose content differs between `commit` and `HEAD`: committed
   * changes only. The candidate list a pin is followed across (proposal
   * 0055). A client without it follows no source out of its own file.
   */
  changedSince?(commit: string): Promise<string[]>;
  /**
   * The commits that touched `path`, newest first, at most `cap` of them. A
   * client without it reads no claim history, so a claim that no longer holds
   * is `changed` with no baseline.
   */
  pageCommits?(path: string, cap: number): Promise<PageHistory>;
  /**
   * Whether the clone is shallow, so a commit it lacks may still be in the
   * history. A client without it, or without `isAncestor`, never re-records
   * a commit for being outside the history.
   */
  shallow?(): Promise<boolean>;
  /**
   * Whether `commit` is `of` or one of its ancestors. A commit the clone does
   * not have is not.
   */
  isAncestor?(commit: string, of: string): Promise<boolean>;
}

/**
 * The files a source may resolve to. Built from `git ls-files` when git is
 * available, else from a walk that follows no symlinks. Every entry is
 * realpath-contained in the root.
 */
export interface SourceIndex {
  files(): readonly string[];
  /** Whether `path` is a tracked file under the root. An encrypted source is decrypted first, then asked here. */
  has(path: string): boolean;
  /**
   * The bytes of a file the index holds. Absent, a file is read from disk
   * under the root. An index over a commit's tree reads them from git, so the
   * classifier answers as of that commit (proposal 0092).
   */
  read?(path: string): Promise<string | undefined>;
}

/**
 * What one run has read so far: each tracked file once, with its lines split
 * once. A run makes one with `createSourceCache` and passes it to every
 * `readSource` it makes, so a source cited a hundred times is read once. It
 * holds whatever the files said when first read, so a run that rewrites files
 * it may later read as sources makes none.
 */
export type SourceCache = Map<string, Promise<{ text: string; lines: readonly string[] } | undefined>>;

/**
 * One checkout a source resolves in: its directory, its tracked files and its
 * git, the triple `classifyCitation` takes. `repo` is its `cite.repos` name,
 * absent for the root (proposal 0100).
 */
export type Checkout = Pick<ClassifyOptions, "root" | "index" | "git"> & {
  repo?: string;
  /** Present for a system that stands in for a checkout (0138): whether it is asked, and its token's variable. */
  system?: { offline: boolean; tokenEnv?: string };
  /** The reader whose command reads this source, which has no earlier versions to give. */
  reader?: (path: string) => string | undefined;
};

/**
 * The checkout an entry's `source.repo` names: the root for none, `undefined`
 * for a name nothing declares. A declared checkout is opened on first use and
 * kept, and one whose directory is missing rejects with a `CiteError`.
 */
export type CheckoutResolver = (repo: string | undefined) => Promise<Checkout | undefined>;

export interface CheckPageOptions {
  /** Absolute directory source paths resolve from. */
  root: string;
  /** Default true. False: page-side rules only; every source status is `skipped`. Claim ends are still judged. */
  checkSources?: boolean;
  /**
   * The encryption key: decrypts encrypted sources and keys their pins.
   * Absent, an encrypted citation is `missing` (no key to decrypt it).
   */
  key?: string;
  severity?: Partial<Record<CiteRule, CiteSeverity>>;
  /**
   * The git client the source index and history are read through. Defaults
   * to one over the root, which is used whenever git is on PATH and the root
   * is inside a work tree. A caller that wants no git at all passes `noGit()`.
   */
  gitClient?: GitClient;
  /**
   * Directory the page's own path resolves from, and so the repository its
   * history is read in. Defaults to `root`, the same directory unless
   * `--root` sent the sources to another checkout.
   */
  pageRoot?: string;
  /** The client the page's history is read through. Defaults to one over `pageRoot`. */
  pageGitClient?: GitClient;
  /** How many commits the claim history walk reads. Defaults to `MAX_PAGE_COMMITS`. */
  pageCommitCap?: number;
  sourceIndex?: SourceIndex;
  /**
   * The checkouts an entry's `source.repo` may name. Absent, an entry with no
   * repo resolves under `root` and every repo is undeclared.
   */
  checkouts?: CheckoutResolver;
  /** Source files already read this run (`createSourceCache`); absent, each citation reads its own. */
  sourceCache?: SourceCache;
  /**
   * The page's citations as merged from a manifest, each with where it sits.
   * Given, the page's own frontmatter `citations` is not read. Without it, a
   * grader calling `checkCitations` on a sidecar page would find no citations.
   */
  citations?: readonly CitationInput[];
  /**
   * The manifest that owns this page's `citations`, when one does. A page
   * that carries its own anyway is `entry-invalid`, in meta's `external:owned`
   * words.
   */
  owned?: { file: string; collection: string };
  /** The page as another system holds it, for a page that is no file (0138). */
  system?: SystemPageState;
}

export interface MintOptions {
  root: string;
  /** `path`, `path:L`, `path:L1-L2`, or an encrypted `~file` with the same line forms. */
  src: string;
  id?: string;
  /** The claim pin, already taken over the page lines. */
  claim?: CitationClaim;
  quote?: boolean;
  /** A commit to record; `false` records none; absent records HEAD when git has one. */
  commitSha?: string | false;
  /**
   * Write `file` encrypted and pin the lines with the keyed pin; needs `key`.
   * A source that is already encrypted stays encrypted either way.
   */
  encrypt?: boolean;
  /** The encryption key: encrypts, decrypts an encrypted source, and keys its pin. */
  key?: string;
  gitClient?: GitClient;
  sourceIndex?: SourceIndex;
}

export type { InlineStatement, TextEdit } from "../shared/statements.js";
/** A validated citation with where it sits and the marker that names it, before classification. */
export interface PageCitation {
  citation: Citation;
  origin: CitationOrigin;
  /** The first marker naming the entry's id. */
  marker?: InlineStatement;
}

/** What `readPage` returns: the entries, the markers, and page-side findings. */
export interface PageCitations {
  file: string;
  format: string;
  content: string;
  /** Offset where the body starts (just past the closing fence, or 0). */
  bodyOffset: number;
  /** File line of body line 1: the first line after the frontmatter, or 1. */
  bodyLine: number;
  citations: PageCitation[];
  statements: InlineStatement[];
  findings: CitationFinding[];
  /** The page's own extracted metadata, which a pointer claim reads, with the line of each value. */
  metadata: ExtractedMetadata;
  /** Whether the page is a strategy record: its own `type` is audience, persona or journey (0108). */
  record: boolean;
}

export interface CheckOptions {
  /** Positional inputs; empty means the configured collections' `paths:` (0041). */
  inputs: string[];
  /**
   * `--collection <name>`, repeatable: the collections this run covers. Empty
   * or absent means every declared one; see `selectCollections`.
   */
  collection?: string[];
  exts?: string[];
  /** `--exclude`, appended to the selected collections' `exclude:` when the run reads from them. */
  exclude?: string[];
  as?: string;
  configPath?: string;
  noConfig?: boolean;
  cwd?: string;
  stdinContent?: string;
  allowEmpty?: boolean;
  respectGitignore?: boolean;
  onNotice?: (message: string) => void;
  onConfigLoaded?: (info: { path: string; dir: string }) => void;
  baseline?: string | boolean;
  writeBaseline?: string | boolean;
  /** `--no-check-sources` (false): page-side rules only. Absent leaves `checkSources:` in charge. */
  checkSources?: boolean;
  /**
   * `--show-diff`: the report will want diffs and commit subjects. The check
   * is the same either way; the run only says, once, when git is not there
   * to give them.
   */
  showDiff?: boolean;
  root?: string;
  /**
   * `--repo`, already split: name -> checkout directory, cwd-relative. Each
   * overrides `cite.repos` for its name (proposal 0100).
   */
  repos?: Record<string, string>;
  /**
   * The git client every page is checked through. Defaults to one over the
   * root, used whenever git is on PATH and the root is inside a work tree; a
   * test hands in a fake.
   */
  gitClient?: GitClient;
  /**
   * The client every page's own history is read through, over the directory
   * the page paths resolve from. Defaults to one there; a test hands in a fake.
   */
  pageGitClient?: GitClient;
  /** Defaults to `process.env`; read for `MANNI_ENCRYPTION_KEY`. A test hands in its own. */
  env?: NodeJS.ProcessEnv;
  /** `--offline`: read nothing over the network. An end that needs it is `skipped` (0138). */
  offline?: boolean;
}

export interface CheckRun {
  results: ValidationResult[];
  summary: import("../meta/index.js").RunSummary;
  frame: import("../meta/index.js").FingerprintContext;
  pages: PageCitationReport[];
  warnings: number;
  notices: number;
  /**
   * The personas and journeys the reported findings' pages serve (proposal
   * 0105). Absent when no reported finding's page names a record.
   */
  impact?: CheckImpact;
}

/** The roll-up, and the sentence each page's findings carry, by page label. */
export interface CheckImpact {
  entries: import("../strategy/index.js").ImpactEntry[];
  serves: Map<string, string>;
}

/** `manni cite show` (proposal 0138): one file, and the lines of it to print. */
export interface ShowOptions {
  /** A path, resolved from `cwd`, a page in another system, or `-`. */
  page: string;
  /** File lines. Absent shows every line. */
  lines?: PageLines;
  /** Force the format. Required with `-`. */
  as?: string;
  configPath?: string;
  noConfig?: boolean;
  onConfigLoaded?: (info: { path: string; dir: string }) => void;
  cwd?: string;
  stdinContent?: string;
  /** Defaults to `process.env`; read for a system's token. */
  env?: NodeJS.ProcessEnv;
}

/** A file as `cite` reads it. */
export interface ShowResult {
  /** The file, posix, relative to the working directory, or `<system>:<id>`. */
  page: string;
  /** A page another system holds: its title, address and version there (0138). */
  title?: string;
  url?: string;
  version?: string;
  /** The line number of `lines[0]`. */
  firstLine: number;
  lines: string[];
}

/** `manni cite history` (proposal 0092): `check`'s input surface, and the walk's bound. */
export interface HistoryOptions
  extends Pick<
    CheckOptions,
    | "inputs"
    | "collection"
    | "exts"
    | "exclude"
    | "as"
    | "configPath"
    | "noConfig"
    | "cwd"
    | "allowEmpty"
    | "respectGitignore"
    | "onNotice"
    | "onConfigLoaded"
    | "root"
    | "env"
  > {
  /** `--newer-than <duration>`: walk only the commits within that span of `HEAD`'s committer time. */
  newerThan?: string;
}

/** A commit a window opened or closed at. */
export interface WindowCommit {
  commit: string;
  /** Committer time, ISO 8601 in UTC, to the second. */
  date: string;
  subject: string;
}

/** One run of first-parent commits at which a citation's source pin did not hold. */
export interface StaleWindow {
  /** The entry's id, or its pointer (`/citations/N`) when it has none. */
  id: string;
  /** The entry's source as it stood when the window opened. */
  source: string;
  rule: "source-changed" | "source-missing" | "source-never-true";
  severity: Severity;
  opened: WindowCommit & { bounded: boolean };
  closed: (WindowCommit & { by: "re-pinned" | "source-restored" | "removed" }) | null;
  /** Committer time to committer time; an open window runs to `HEAD`'s. */
  seconds: number;
  /** Tags reachable from `HEAD` that contain the opening commit and not the closing one, oldest first. */
  releases: string[];
  /** The page's earlier paths while the window was open, oldest first. */
  formerly: string[];
}

export interface HistoryPage {
  file: string;
  windows: StaleWindow[];
}

export interface HistorySummary {
  head: string;
  walked: { commits: number; from: string; to: string };
  files: number;
  citations: number;
  windows: number;
  open: number;
  staleSeconds: number;
  bySeverity: Record<Severity, number>;
  releases: string[];
  skipped: { encrypted: number };
}

export interface HistoryRun {
  summary: HistorySummary;
  pages: HistoryPage[];
}


export interface AddOptions {
  page: string;
  /** The claim's lines as an editor numbers them (`page:L`, `page:L1-L2`). Absent: a bare pin. */
  pageLines?: PageLines;
  /**
   * The claim as a JSON Pointer into the page's metadata: `record#/pains/0`
   * gives `/pains/0`. On a strategy record only (proposal 0108).
   */
  pagePointer?: string;
  src: string;
  id?: string;
  /** Write a marker above the page lines instead of claim lines, and pin the text it anchors. Needs `pageLines` and `id`. */
  marker?: boolean;
  /** The page lines are a fenced block that reproduces the source. Needs `pageLines`. */
  quote?: boolean;
  /**
   * `--encrypt`: write `file` encrypted, with a keyed pin, even when no key is
   * available yet, in which case `confirm` is asked whether to generate one.
   * Absent, an available key encrypts the source. `false` is `--no-encrypt`:
   * the source stays plain whether or not there is a key.
   */
  encrypt?: boolean;
  /**
   * `--encrypt-claim`: pin the claim's lines with a keyed hash, asking for a
   * key as `encrypt` does. Absent, the claim's hash is plain (proposal 0138).
   */
  encryptClaim?: boolean;
  /** `false` records no `commit-sha`. */
  commitSha?: boolean;
  dryRun?: boolean;
  as?: string;
  configPath?: string;
  noConfig?: boolean;
  cwd?: string;
  stdinContent?: string;
  root?: string;
  /**
   * `--repo`, already split: name -> checkout directory, cwd-relative. Each
   * overrides `cite.repos` for its name (proposal 0100).
   */
  repos?: Record<string, string>;
  /**
   * The git client HEAD and the source index are read through. Defaults to
   * one over the root; a test hands in a fake.
   */
  gitClient?: GitClient;
  /** Defaults to `process.env`; read for `MANNI_ENCRYPTION_KEY`. A test hands in its own. */
  env?: NodeJS.ProcessEnv;
  onNotice?: (message: string) => void;
  onConfigLoaded?: (info: { path: string; dir: string }) => void;
  /**
   * Asked when `encrypt` needs a key and there is none; the CLI passes
   * `terminalConfirm()`. Absent, the add refuses instead of asking.
   */
  confirm?: Confirm;
}

/** The manifest half of a write: what it says now, and whether it was saved. */
export interface ManifestWrite {
  /** The manifest as the run reports it. */
  file: string;
  /** 1-based line the written entry now sits on. */
  line: number;
  /** The whole manifest, rewritten. */
  content: string;
  diff: string;
  written: boolean;
}

export interface AddResult {
  file: string;
  citation: Citation;
  /**
   * Where the entry was written: the page's frontmatter, or the manifest the
   * page's collection declares. The config decides, not a flag.
   */
  placed: "frontmatter" | "manifest";
  /** The manifest the entry went to, under `placed: "manifest"`. */
  manifest?: ManifestWrite;
  /** File lines of the claim after the write: the claim lines, or the text the marker anchors. */
  claimLines?: PageLines;
  /** File line of the marker that names the entry, under `marker`. */
  markerLine?: number;
  /**
   * Whether the id joined the list of a marker already there, rather than
   * getting a marker line of its own. A join moves no line on the page.
   */
  markerJoined?: boolean;
  /**
   * Whether a marker already there named the id before this run, with no entry
   * for it, so the entry pins what it anchors and the page body is unchanged.
   */
  markerAdopted?: boolean;
  /**
   * The first pinned source line, as the file holds it, so a mis-typed range
   * is visible at write time. Absent for a whole file, which has no first
   * line worth naming, and for an encrypted source, which no output reveals.
   */
  sourceLine?: string;
  /** The rewritten page. */
  content: string;
  diff: string;
  written: boolean;
}

export interface UpdateOptions extends Omit<CheckOptions, "baseline" | "writeBaseline"> {
  accept?: boolean;
  only?: string[];
  dryRun?: boolean;
  /**
   * Re-record `commit-sha` where the recorded commit does not contain the
   * pinned lines. Rewrites that one field and nothing else.
   */
  recommit?: boolean;
}

/**
 * One end `update` rewrote.
 *
 * Read the typed pairs: `fromLines`/`toLines` for lines, `fromPin`/`toPin`
 * for pins. `from` and `to` carry the same values, but which of the two a row
 * holds depends on the row, so they are easy to misuse.
 */
/** Why `--recommit` re-recorded a commit. */
export type RecommitReason = "not-contained" | "not-in-history";

export interface UpdateRewrite {
  id?: string;
  /** Index in the page's `citations`. */
  index: number;
  /** File line of the entry. */
  line?: number;
  end: "claim" | "source" | "marker";
  /**
   * `re-anchored` covers both re-pins: the pin held over another span (0054),
   * and the words held while the anchor moved (0053). `status` is what tells
   * those apart. `replaced` is a claim `--accept` refused to re-pin.
   */
  reason: "moved" | "accepted" | "re-anchored" | "shifted" | "replaced" | "recommitted";
  /**
   * The status that was repaired. `replaced` is a claim whose line held
   * wholly other text, accepted because `--only` named it.
   */
  status: "moved" | "changed" | "reanchored" | "replaced" | "never-true" | "misplaced" | "current";
  /**
   * Before and after. A moved or shifted claim, and a moved marker: file
   * lines. A moved source: its `src`. An accepted or re-anchored end: its pin.
   * The typed pairs below say which, so prefer them.
   */
  from: string;
  to: string;
  /** A moved marker, or a moved or shifted claim: its file lines, before and after. */
  fromLines?: string;
  toLines?: string;
  /** An accepted or re-anchored end: its pin, before and after. */
  fromPin?: string;
  toPin?: string;
  /** A re-committed source: the commit it recorded, and the one it records now. */
  fromCommit?: string;
  toCommit?: string;
  /**
   * A re-committed source: why the recorded commit could not stand.
   * `not-contained`: it does not hold the pinned lines. `not-in-history`: it
   * holds them, but is not in the history of HEAD.
   */
  because?: RecommitReason;
  /** A pointer claim: the pointer it was re-pinned or refused at (proposal 0108). */
  pointer?: string;
  /** A re-anchored claim: the span that held, in file lines. */
  lines?: string;
  /** A re-anchored claim: the span now pinned, in file lines. */
  newLines?: string;
  /** An accepted, re-anchored or refused claim: the file line of its first body line. */
  at?: number;
  /** An accepted claim a marker anchors: the marker's file line. Pretty-only. */
  markerLine?: number;
  /** An accepted claim: the text now pinned, whitespace collapsed. */
  text?: string;
  /** An accepted source: its `src`. */
  src?: string;
  /**
   * An accepted source: the commit recorded in the entry, when it records
   * one. A re-anchored or refused claim: the baseline its words were read
   * against.
   */
  commitSha?: string;
  /**
   * A refused claim the word-overlap test refused: the share of the claim's
   * words, from 0 to 1, that its line still holds. Absent on a claim the
   * sentence test refused, which is how a report tells the two apart.
   */
  wordShare?: number;
}

export interface UpdatePage {
  file: string;
  rewritten: UpdateRewrite[];
  /**
   * Claims `--accept` refused to re-pin, because the stored first line now
   * holds text that shares no sentence with the claim at its baseline, or too
   * few of its words. Each carries `reason: "replaced"`, and each is work left
   * undone: exit 1.
   */
  refused: UpdateRewrite[];
  skipped: CitationFinding[];
  diff: string;
  written: boolean;
  /** The rewritten page, for the stdin input only: it has no file to be written to. */
  content?: string;
}

/** One manifest a run rewrote: what changed in it, and whether it was saved. */
export interface ManifestChange {
  /** The manifest as the run reports it. */
  file: string;
  diff: string;
  written: boolean;
}

export interface UpdateRun {
  pages: UpdatePage[];
  rewritten: number;
  skipped: number;
  /** The manifests this run rewrote, each written once however many pages it holds. */
  manifests?: ManifestChange[];
  exitCode: 0 | 1;
}

export interface RemoveOptions
  extends Omit<CheckOptions, "baseline" | "writeBaseline" | "checkSources" | "showDiff" | "repos"> {
  /**
   * `--only <id>`, repeatable: the entries to remove, each named by its id or
   * by its pointer (`/citations/N`). Required, and an empty list is a
   * refusal: `remove` never takes every citation off a page.
   */
  only: string[];
  dryRun?: boolean;
}

/** One entry `remove` took out, and the markers that went with it. */
export interface Removal {
  id?: string;
  /** Index in the page's `citations`. Absent for a marker that named no entry. */
  index?: number;
  /** Where the entry was kept. Absent for a marker that named no entry. */
  origin?: { kind: OriginKind; file: string; line?: number };
  /** File lines of the markers removed with it, in the page as it was. */
  markerLines: number[];
}

export interface RemovePage {
  file: string;
  removed: Removal[];
  diff: string;
  written: boolean;
  /** The rewritten page, for the stdin input only: it has no file to be written to. */
  content?: string;
}

export interface RemoveRun {
  pages: RemovePage[];
  /** Entries removed, counting a marker that named no entry as one. */
  removed: number;
  /** The manifests this run rewrote, each written once however many pages it holds. */
  manifests?: ManifestChange[];
}

/** One citation `reencryptCitations` rewrote: where it sits, and its source before and after. */
export interface ReencryptedCitation {
  /** `claim` for a claim's hash. Absent for the source, whose `from` and `to` are its paths. */
  end?: "claim";
  id?: string;
  /** Index in `citations`. */
  index?: number;
  /** File line of the entry. */
  line?: number;
  /** `file` and its line suffix, under the old key and under the new. For a claim, its pin. */
  from: string;
  to: string;
}

/** What `reencryptCitations` did to one page. */
export interface ReencryptCitationsResult {
  /** The page with every re-encrypted citation rewritten; the input itself when none was. */
  content: string;
  rewritten: ReencryptedCitation[];
  /** Citations that could not be re-encrypted, and why. A message never names a path. */
  skipped: { id?: string; index?: number; line?: number; message: string }[];
}

/**
 * Config under `cite:` in manni.config.yaml, camelCase as `meta:` is. The
 * document set is not here: proposal 0041 moved `paths` and `exclude` to the
 * family-level `collections:` list, which every tool reads. Neither is the
 * encryption key, the top-level `encryptionKey:` every tool reads (0045).
 */
export interface CiteConfig {
  allowEmpty?: boolean;
  respectGitignore?: boolean;
  root?: string;
  /** `cite.repos`: name -> checkout directory, relative to the config file (proposal 0100). */
  repos?: Record<string, string>;
  baseline?: string;
  checkSources?: boolean;
  severity?: Partial<Record<CiteRule, CiteSeverity>>;
}

export interface LoadedCiteConfig {
  config: CiteConfig;
  path: string;
  dir: string;
  /** The file as the user would name it, for messages. */
  source: string;
  /** The family file's top-level `collections:`, parsed by the shared layer (0041). */
  collections: CollectionConfig[];
}

/** What every command core resolves before touching a file. */
export interface CiteRun {
  config: CiteConfig | null;
  /** The positional inputs, or the selected collections' `paths:` in declaration order. */
  inputs: string[];
  /** Directory the inputs resolve from: cwd for positional inputs, the config directory for collections. */
  base: string;
  /**
   * The collections this run covers: every declared one, or the ones
   * `--collection` named. `[]` when no config governs the run.
   */
  collections: CollectionConfig[];
  /** Whether `inputs` came from the collections rather than the command line. */
  fromCollections: boolean;
  configDir?: string;
  configPath?: string;
  /** The config file as the user would name it, for messages. */
  configSource?: string;
  /** Absolute root source paths resolve from. */
  root: string;
  /**
   * Each checkout an entry's `source.repo` may name, as an absolute
   * directory: `cite.repos` against the config directory, overridden per
   * name by `--repo` against cwd. `{}` when none is declared.
   */
  repos: Record<string, string>;
  /** The systems `tools:` configures, and the pages read from them (0138). */
  systems: Systems;
  /** The run's inputs that name pages in a system, apart from `inputs`. */
  systemInputs: string[];
  /**
   * The family encryption key (proposal 0045): `MANNI_ENCRYPTION_KEY`, else
   * the config's top-level `encryptionKey:`. Absent when neither is set.
   */
  key?: string;
  /** Where `key` came from. The environment wins over the config. */
  keySource: KeySource;
  /**
   * The config file that governs the run, as discovery found it. A write
   * that needs a key (`add --encrypt` with none) puts one there.
   */
  configFile?: ConfigFile;
}
