/**
 * The citation tool's programmatic API, exported from the package as the
 * `cite` namespace: `import { cite } from "@hawkeyexl/manni"`.
 */
export * from "./types.js";
export { CiteError } from "./errors.js";
export { DEFAULT_SEVERITY, RULE_ID_PREFIX, isCiteRule, resolveSeverity, ruleId } from "./core/severity.js";
export {
  FILE_PATTERN,
  SRC_PATTERN,
  formatSrc,
  lineSpec,
  parseLines,
  parseSrc,
  rangeLines,
  sourceRange,
  spellLines,
  spellSource,
} from "./core/range.js";
export { hashLines, hashRange, isKeyedPin, normalizeText, sliceLines, splitLines } from "./core/hash.js";
export { shortCommit, shortLine, shortPin, shortSrc, spellAt } from "./core/spell.js";
export { buildSourceIndex, readSource } from "./core/sources.js";
export type { BuildIndexOptions, ReadSourceResult } from "./core/sources.js";
export {
  isUnitText,
  markerClaimEnd,
  markerRunAt,
  misplacedMarkerAt,
  misplacedMarkers,
  movedUnit,
  pre43Span,
  splitUnit,
  unitText,
} from "./core/reanchor.js";
export type { MisplacedMarker } from "./core/reanchor.js";
export {
  anchoredLines,
  detectEol,
  fenceSpanAt,
  fencedBlockAfter,
  fencedBlockAt,
  fencedBlocks,
  formatStatement,
  insideFence,
  isBoundLine,
  isTableRow,
  lineAt,
  offsetOfLine,
  paragraphAfter,
  parseStatements,
  statementForms,
} from "./core/statements.js";
export type { StatementForm } from "./core/statements.js";
export {
  blockMatches,
  claimEnd,
  claimLine,
  markerUnit,
  noUnitAt,
  normalizeWhitespace,
  pinOfLines,
  toBodyLines,
  toFileLines,
  unitAt,
} from "./core/claims.js";
export type { ClaimUnit, NoUnit } from "./core/claims.js";
export {
  GIT_UNAVAILABLE_COMMIT,
  GIT_UNAVAILABLE_HISTORY,
  PAGE_HISTORY_UNAVAILABLE,
  SOURCE_HISTORY_UNAVAILABLE,
  gitClient,
  noGit,
} from "./core/git.js";
export {
  MAX_PAGE_COMMITS,
  claimDiff,
  claimHistory,
  claimWords,
  holdsWords,
  refineClaim,
  runsHolding,
  sentencesOf,
  sharesSentence,
  stripMarkers,
} from "./core/history.js";
export type { ClaimHistory, ClaimHistoryInput, RefineClaimInput } from "./core/history.js";
export { MAX_RANGE_LINES, MOVE_BUDGET_BYTES, MOVE_WINDOW_LINES, classifyCitation, findWindows, historyOf } from "./core/classify.js";
export type { ClassifyOptions, FindWindowsOptions, History } from "./core/classify.js";
export {
  MARKER_JSON,
  MAX_MARKERS_PER_PAGE,
  bodyLineOf,
  citationInputs,
  ownedMessage,
  pickExtractor,
  readPage,
  validateEntry,
} from "./core/page.js";
export { shiftedEntries, withClaimLines } from "./core/shift.js";
export type { ShiftOptions, Shifted } from "./core/shift.js";
export {
  CITATIONS_KEY,
  duplicateJoinRefusal,
  loadCitationSidecars,
  orphanRefusal,
  sidecarsFor,
  twoManifestsRefusal,
  urlManifestRefusal,
} from "./core/sidecar.js";
export type {
  CitationManifest,
  CitationSidecars,
  LoadSidecarOptions,
  PageSidecar,
} from "./core/sidecar.js";
export { ManifestSet, itemLine, splice } from "./core/manifest.js";
export type { HeldManifest } from "./core/manifest.js";
export type { ReadPageOptions } from "./core/page.js";
export { checkCitations } from "./core/check-page.js";
export {
  claimMessageFor,
  errorSite,
  findingsFor,
  messageFor,
  misplacedMessageFor,
  toValidationResult,
} from "./core/adapt.js";
export {
  appendFrontmatterCitation,
  entryObject,
  insertStatementBefore,
  removeFrontmatterCitations,
  removeLine,
  spliceEntryField,
  unifiedDiff,
} from "./core/write.js";
export type { EntryPath } from "./core/write.js";
export { mintCitation } from "./core/mint.js";
export {
  CITE_SECTION,
  DEFAULT_CITE_BASELINE_PATH,
  loadCiteConfig,
  parseCiteConfig,
  parseRepoFlags,
  readCiteConfigFile,
  resolveCiteRun,
} from "./core/config.js";
export type { CiteRunOptions } from "./core/config.js";

export { checkoutResolver, runCheck } from "./commands/check.js";
export { runAdd } from "./commands/add.js";
export { runRemove } from "./commands/remove.js";
export { runUpdate } from "./commands/update.js";
export { runHistory } from "./commands/history.js";
export { runShow } from "./commands/show.js";
export { reencryptCitationEntries, reencryptCitations } from "./core/reencrypt.js";
export type { ReencryptEntriesResult, ReencryptOptions } from "./core/reencrypt.js";
export {
  refusalLine,
  removalLine,
  renderCheckPretty,
  renderHistoryPretty,
  renderRemovePretty,
  renderUpdatePretty,
  rewriteLine,
} from "./reporters/pretty.js";
export type { PrettyOptions } from "./reporters/pretty.js";
export { renderCheckJson, renderHistoryJson, renderRemoveJson, renderUpdateJson } from "./reporters/json.js";
export { renderCheckGithub } from "./reporters/github.js";
