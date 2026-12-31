/**
 * `manni cite check`: resolve targets, check every page, settle the baseline.
 *
 * The run shape is meta's `validate`: `resolveCiteRun` → `resolveTargetSet` /
 * `assertNonEmpty` → one `checkCitations` per page → `settleBaseline`. One git
 * client and one source index are built for the run and handed to every page,
 * so a thousand pages against one root cost one `git ls-files`. `prepareRun`
 * is the shared front half; `update` runs the same one.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import {
  isErrorSeverity,
  type FieldError,
  type FingerprintContext,
  type MetadataExtractor,
  type RunSummary,
  type ValidationResult,
} from "../../meta/index.js";
import {
  assertNonEmpty,
  gitignoreOptions,
  resolveBaselineRequest,
  resolveTargetSet,
  settleBaseline,
  STDIN_LABEL,
  STDIN_TOKEN,
} from "../../meta/internal.js";
import { toValidationResult } from "../core/adapt.js";
import { checkCitations } from "../core/check-page.js";
import { DEFAULT_CITE_BASELINE_PATH, resolveCiteRun } from "../core/config.js";
import { isReadOnly, pageExtensions, pageFormat, refuseStdin, requireText } from "../readers/index.js";
import { isWholeSystem, systemPage, systemPatternCovers } from "../../shared/systems.js";
import { GIT_UNAVAILABLE_HISTORY, checkoutNotice, gitClient } from "../core/git.js";
import {
  duplicateJoinRefusal,
  ignoredManifestWarning,
  orphanRefusal,
  sidecarsFor,
  type CitationSidecars,
  type PageSidecar,
} from "../core/sidecar.js";
import { systemCheckout, withReaders } from "../core/system-sources.js";
import type { Systems } from "../core/systems.js";
import { createSourceCache, repoIndexFor, sourceIndexFor } from "../core/sources.js";
import { warn } from "../../shared/warn.js";
import { ToolError } from "../../shared/errors.js";
import { impactOf, loadServing, servesSentence, type ImpactFinding, type ServingSet } from "../../strategy/index.js";
import { CiteError } from "../errors.js";
import type {
  CheckImpact,
  CheckOptions,
  CheckPageOptions,
  CheckRun,
  Checkout,
  CheckoutResolver,
  CiteRun,
  GitClient,
  PageCitationReport,
  SystemPageState,
} from "../types.js";
import { STDIN_REQUIRES_AS } from "../../shared/cli-options.js";

/** What `check` and `update` settle before touching a page. */
export interface PreparedRun {
  cwd: string;
  run: CiteRun;
  /** Files to process, posix and relative to `run.base`, then the pages other systems hold, by name. */
  files: string[];
  /** The `--as` format for this page, which a page another system holds has none of. */
  formatOf: (label: string) => string | undefined;
  gitignoreSkipped: number;
  usingStdin: boolean;
  /** The `--as` extractor, validated. */
  forced?: MetadataExtractor;
  /** What every `checkCitations` call in the run shares: root, key, table, client, index. */
  pageOptions: CheckPageOptions;
  /** The git client every page shares, the one in `pageOptions`. */
  git: GitClient;
  /** The manifests that own `citations`, or `null` when none does. */
  sidecars: CitationSidecars | null;
  /**
   * What this page's manifest supplies, and the options that carry it. One
   * call per page, so a page named by path still finds its sidecar.
   */
  setupFor: (label: string, content: string) => Promise<PageSetup>;
  /** A resolved target's text, as `cite` reads it. */
  readTarget: (file: string) => Promise<string>;
  /** Whether a flag reshaped the input set, which turns the corpus checks off. */
  scopedByFlags: boolean;
  /** The collections a `--collection` run narrowed to; `undefined` for a whole corpus. */
  covered?: string[];
}

/** One page's manifest entries, and the check options that carry them. */
export interface PageSetup {
  options: CheckPageOptions;
  /**
   * Absent when no collection keeps citations in a manifest. Its `owner` is
   * absent when none keeps this page's.
   */
  sidecar?: PageSidecar;
}

/**
 * The join values pages carried, for the duplicate-join refusal and the
 * orphan check that follows the per-page loop.
 */
export interface JoinHits {
  record: (page: PageSidecar, label: string) => void;
  /** Field -> the values loaded pages carried. */
  matched: Map<string, Set<string>>;
}

export function joinHits(): JoinHits {
  const matched = new Map<string, Set<string>>();
  const seen = new Map<string, { file: string; labels: string[] }>();
  return {
    matched,
    record(page, label) {
      for (const join of page.joins) {
        const values = matched.get(join.field) ?? new Set<string>();
        values.add(join.value);
        matched.set(join.field, values);
        // cite writes only the citations a manifest keeps, so only those pages collide.
        if (page.owner === undefined) continue;
        const id = `${join.field}\u0000${join.value}`;
        const hit = seen.get(id) ?? { file: join.file, labels: [] };
        if (!hit.labels.includes(label)) hit.labels.push(label);
        seen.set(id, hit);
        // Two pages behind one entry: the manifest cannot tell them apart,
        // and a write would land on whichever the run reached last.
        if (hit.labels.length > 1) {
          throw new CiteError(
            duplicateJoinRefusal(join.field, join.value, join.file, hit.labels),
          );
        }
      }
    },
  };
}

/** What a command's sources mean to it, where that is not `check`'s answer. */
export interface SourceNeeds {
  /** `false` for a run that needs only the entries: a page manni can only read is not read. */
  pages?: boolean;
  /** The run cannot work without them: `--no-check-sources` is refused (`update`). */
  require?: boolean;
  /** The run resolves `src:` paths at all. `false` for `remove`, which edits the page. */
  resolve?: boolean;
}

/**
 * The front half of a run: which config governs it, which files it covers,
 * and the clients every page shares. `action` is the past-tense verb the
 * empty-set error uses ("checked"), `verb` the imperative one ("check").
 */
export async function prepareRun(
  opts: CheckOptions,
  action: string,
  verb: string,
  sources: SourceNeeds = {},
): Promise<PreparedRun> {
  const requireSources = sources.require === true;
  const cwd = resolve(opts.cwd ?? process.cwd());
  const run = await resolveCiteRun({
    cwd,
    configPath: opts.configPath,
    noConfig: opts.noConfig,
    inputs: opts.inputs,
    collection: opts.collection,
    root: opts.root,
    ...(opts.repos === undefined ? {} : { repos: opts.repos }),
    onConfigLoaded: opts.onConfigLoaded,
    onNotice: opts.onNotice,
    env: opts.env,
    offline: opts.offline === true,
    ...(sources.resolve === false ? { resolvesSources: false } : {}),
  });
  const { config, inputs, base } = run;

  const checkSources = opts.checkSources ?? config?.checkSources ?? true;
  if (requireSources && !checkSources) {
    throw new CiteError(`${verb} needs the sources: drop --no-check-sources (or \`checkSources: false\`).`);
  }
  if (inputs.length === 0 && run.systemInputs.length === 0) {
    throw new CiteError(
      `No files to ${verb}. Pass paths/globs, or declare a collection under \`collections:\` in manni.config.yaml.`,
    );
  }

  const usingStdin = inputs.includes(STDIN_TOKEN);
  const forced = opts.as === undefined ? undefined : pageFormat(opts.as);
  if (opts.as !== undefined && forced === undefined) {
    throw new CiteError(
      `Unknown format "${opts.as}". Supported extensions: ${pageExtensions().join(", ")}.`,
    );
  }
  if (usingStdin && forced === undefined) {
    throw new CiteError(STDIN_REQUIRES_AS);
  }
  if (usingStdin) refuseStdin(forced?.name);

  const exts = opts.exts ?? forced?.extensions;
  const fileInputs = inputs.filter((input) => input !== STDIN_TOKEN);
  const allowEmpty = opts.allowEmpty ?? config?.allowEmpty;
  // A collection's `exclude:` shapes the collection, so it applies when the
  // inputs came from the collections and never to a path the operator typed.
  // `--exclude` filters either way; the union is deduplicated, first spelling wins.
  const exclude = [
    ...new Set([
      ...(opts.exclude ?? []),
      ...(run.fromCollections ? run.collections.flatMap((c) => c.exclude) : []),
    ]),
  ];
  const { files, gitignoreSkipped } = await resolveTargetSet({
    inputs: fileInputs,
    // Every page cite reads, so a directory of Word files is not skipped. The
    // empty-set message below names extensions only when somebody chose them.
    exts: exts ?? [...pageExtensions(), ...run.systems.extensions()],
    exclude,
    cwd: base,
    allowEmpty,
    ...gitignoreOptions({
      flag: opts.respectGitignore,
      configured: config?.respectGitignore,
      onNotice: opts.onNotice,
    }),
  });
  const refuseEmpty = (found: readonly string[]): void => {
    assertNonEmpty({
      files: [...found],
      inputs: [...fileInputs, ...run.systemInputs],
      usingStdin,
      allowEmpty,
      exclude,
      exts,
      gitignoreSkipped,
      action,
    });
  };
  // Pages other systems hold are found in the manifests below, not by a walk.
  if (run.systemInputs.length === 0) refuseEmpty(files);

  // Git is used whenever it is there: on PATH, with the root inside a work
  // tree. Where it is not, the index is a walk and history is off, and a page
  // whose citations wanted history says so (see `checkCitations`).
  const git = opts.gitClient ?? gitClient(run.root);
  // A claim's history is the page's own, so it is read in the repository the
  // page paths resolve from, which is not the sources' under `--root`.
  const pageGit =
    opts.pageGitClient ?? (run.base === run.root ? git : gitClient(run.base));
  const pageOptions: CheckPageOptions = {
    root: run.root,
    checkSources,
    key: run.key,
    severity: config?.severity,
    gitClient: git,
    pageRoot: run.base,
    pageGitClient: pageGit,
  };
  if (checkSources) {
    const index = await sourceIndexFor(run.root, git);
    pageOptions.sourceIndex = index;
    pageOptions.checkouts = checkoutResolver({ root: run.root, index, git }, run.repos, run.systems);
  }

  // The sidecar manifests, read once per run. Membership is every declared
  // collection's, whatever this run selected, so a page given by path still
  // finds the manifest that owns its citations.
  // A `{page}` manifest (0058) is read for exactly the pages this run checks.
  const sidecars = await sidecarsFor(run, { pages: files.map((file) => resolve(base, file)) });
  const covered = (opts.collection?.length ?? 0) > 0 ? run.collections.map((c) => c.name) : undefined;
  const cited = sidecars?.systemPages(covered) ?? [];
  const systemFiles = new Set(
    run.systemInputs
      .flatMap((input) => (isWholeSystem(input) ? cited.filter((label) => systemPatternCovers(input, label)) : [input]))
      .filter((label) => !(opts.exclude ?? []).some((pattern) => systemPatternCovers(pattern, label))),
  );
  if (run.systemInputs.length > 0) refuseEmpty([...files, ...systemFiles]);
  /** Each page another system holds, once this run has read it. */
  const states = new Map<string, SystemPageState>();
  const formatOf = (label: string): string | undefined => 
    systemPage(label) === undefined ? (forced?.name ?? run.systems.readerOf(label)) : undefined;

  const setupFor = async (label: string, content: string): Promise<PageSetup> => {
    const page = await sidecars?.forPage(label, content, formatOf(label));
    const system = states.get(label);
    const shared = system === undefined ? pageOptions : { ...pageOptions, system };
    if (page === undefined) return { options: shared };
    if (page.owner === undefined) return { options: shared, sidecar: page };
    return {
      sidecar: page,
      options: {
        ...shared,
        owned: { file: page.owner.file, collection: page.owner.collection },
        ...(page.citations === undefined ? {} : { citations: page.citations }),
      },
    };
  };

  // A Word file nothing cites is never opened. A directory may hold one that
  // is locked, encrypted or damaged, and it has no claim to check.
  const readTarget = async (file: string): Promise<string> => {
    if (isReadOnly(file, formatOf(file)) && (await setupFor(file, "")).options.citations === undefined) return "";
    if (systemPage(file) !== undefined || (forced === undefined && run.systems.readerOf(file) !== undefined)) {
      const state: SystemPageState =
        sources.pages === false ? { content: "", unread: "offline" } : await run.systems.read(file, resolve(base, file));
      states.set(file, state);
      return state.content;
    }
    return requireText(file, await readFile(resolve(base, file)), forced?.name);
  };

  // The corpus invariant meta's orphan checks use: any CLI reshaping of the
  // input set means the operator chose to look at part of the corpus, and an
  // entry for the rest is expected rather than orphaned. `--collection` is
  // not such a reshaping; it makes each named collection a corpus of its own.
  const scopedByFlags =
    // The inputs the operator typed, not the collection globs they resolved
    // to: a corpus run has none of the first and all of the second.
    opts.inputs.length > 0 ||
    usingStdin ||
    opts.as !== undefined ||
    opts.exts !== undefined ||
    (opts.exclude !== undefined && opts.exclude.length > 0) ||
    opts.respectGitignore !== undefined;

  return {
    cwd,
    run,
    files: [...files, ...systemFiles],
    formatOf,
    gitignoreSkipped,
    usingStdin,
    forced,
    pageOptions,
    git,
    sidecars,
    setupFor,
    readTarget,
    scopedByFlags,
    ...(covered === undefined ? {} : { covered }),
  };
}

/**
 * The run's checkouts: the root as built, and each declared repo opened the
 * first time an entry names it and kept for the rest of the run. A repo no
 * entry names is never opened, so a job need check out only what its pages
 * cite (proposal 0100).
 */
export function checkoutResolver(
  root: Checkout,
  repos: Readonly<Record<string, string>>,
  /** The systems an entry's `source.repo` may name in place of a checkout, and the readers (0138). */
  systems?: Systems,
): CheckoutResolver {
  const read = (checkout: Checkout): Checkout => (systems === undefined ? checkout : withReaders(checkout, systems));
  const top = read(root);
  const opened = new Map<string, Promise<Checkout>>();
  return (repo) => {
    if (repo === undefined) return Promise.resolve(top);
    if (systems?.has(repo) === true) return Promise.resolve(systemCheckout(systems, repo));
    const dir = Object.hasOwn(repos, repo) ? repos[repo] : undefined;
    if (dir === undefined) return Promise.resolve(undefined);
    let held = opened.get(repo);
    if (held === undefined) {
      const git = gitClient(dir);
      held = repoIndexFor(repo, dir, git).then((index) => read({ root: dir, index, git, repo }));
      opened.set(repo, held);
    }
    return held;
  };
}

/**
 * The manifest entries a corpus run found nothing for, and the stray
 * `{page}` manifests (proposal 0058). A run the CLI narrowed checks nothing:
 * it never claimed to cover the corpus.
 *
 * A whole run, not narrowed by `--collection` either, also warns once for a
 * page's own manifest that `.gitignore` covers: CI checks out the page
 * without it.
 */
export async function assertNoOrphans(prepared: PreparedRun): Promise<void> {
  const { sidecars } = prepared;
  if (sidecars === null || prepared.scopedByFlags) return;
  const orphans = sidecars.orphans(prepared.files, prepared.covered);
  if (orphans.length > 0) throw orphanRefusal(orphans);
  if (prepared.covered !== undefined) return;
  for (const file of await sidecars.ignoredManifests(prepared.files)) warn(ignoredManifestWarning(file));
}

/** The same invariant, for field-joined entries no loaded page matched. */
export function assertNoOrphanJoins(prepared: PreparedRun, hits: JoinHits): void {
  const { sidecars } = prepared;
  if (sidecars === null || prepared.scopedByFlags) return;
  const orphans = sidecars.orphanJoins(hits.matched, prepared.covered);
  if (orphans.length > 0) throw orphanRefusal(orphans);
}

/**
 * Run-level notices are said once per run, however many pages raised them.
 * `also` is what the run has to say beyond its pages: said after them, and
 * not again when a page already said it.
 */
export function sayNotices(
  pages: readonly PageCitationReport[],
  onNotice: CheckOptions["onNotice"],
  also: readonly string[] = [],
): void {
  const said = new Set<string>();
  for (const notice of [...pages.flatMap((page) => page.notices), ...also]) {
    if (said.has(notice)) continue;
    said.add(notice);
    onNotice?.(notice);
  }
}

export async function runCheck(opts: CheckOptions): Promise<CheckRun> {
  const prepared = await prepareRun(opts, "checked", "check");
  const { cwd, run, files, gitignoreSkipped, usingStdin, pageOptions } = prepared;
  await assertNoOrphans(prepared);
  const hits = joinHits();
  // A check writes nothing, so a source read for one page is still true for the next.
  pageOptions.sourceCache = createSourceCache();

  const pages: PageCitationReport[] = [];
  const checkOne = async (label: string, content: string): Promise<void> => {
    const setup = await prepared.setupFor(label, content);
    if (setup.sidecar !== undefined) hits.record(setup.sidecar, label);
    pages.push(await checkCitations({ file: label, content, format: prepared.formatOf(label) }, setup.options));
  };
  if (usingStdin) await checkOne(STDIN_LABEL, opts.stdinContent ?? "");
  for (const file of files) await checkOne(file, await prepared.readTarget(file));
  assertNoOrphanJoins(prepared, hits);
  // `--show-diff` wants history whatever the pages carry, from the root and
  // from each checkout an entry named. With the sources off nothing is
  // classified, so nothing wants git.
  const also: string[] = [];
  const { checkouts } = pageOptions;
  if (opts.showDiff === true && checkouts !== undefined) {
    const named = pages.flatMap((page) => page.citations.map((c) => c.source.repo));
    for (const repo of new Set([undefined, ...named])) {
      const checkout = await checkouts(repo);
      if (checkout !== undefined && checkout.system === undefined && !(await checkout.git.available())) {
        also.push(checkoutNotice(repo, GIT_UNAVAILABLE_HISTORY));
      }
    }
  }
  sayNotices(pages, opts.onNotice, also);

  const results = pages.map(toValidationResult);
  // Fingerprints must not depend on where the command was run from, so they
  // are measured from the config's directory when one governs the run.
  const frame: FingerprintContext = { cwd, base: run.configDir ?? cwd, runBase: run.base };
  const request = resolveBaselineRequest(opts, run.config?.baseline, run.configDir, cwd, {
    current: DEFAULT_CITE_BASELINE_PATH,
  });
  // The ratchet's own not-found error names `meta validate`; this tool's
  // baseline is recorded by its own command, so the advice has to say so.
  if (request !== null && !request.write && !existsSync(request.absPath)) {
    throw new CiteError(
      `Baseline "${request.label}" not found. Record one with \`manni cite check --write-baseline\`, or drop --baseline.`,
    );
  }
  const { results: reported, baseline } = await settleBaseline(results, request, frame);

  const failed = reported.filter((r) => !r.ok).length;
  const count = (keep: (e: FieldError) => boolean): number =>
    reported.reduce((n, r) => n + r.errors.filter(keep).length, 0);
  const warnings = count((e) => e.severity === "warning");
  const notices = count((e) => e.severity === "notice");
  const summary: RunSummary = {
    files: reported.length,
    passed: reported.length - failed,
    failed,
    errors: count(isErrorSeverity),
    // Omitted at zero, as meta's summary has them, so the JSON shape of a
    // clean run is the one every consumer of `meta validate` already reads.
    ...(warnings > 0 ? { warnings } : {}),
    ...(notices > 0 ? { notices } : {}),
    ...(gitignoreSkipped > 0 ? { gitignoreSkipped } : {}),
    ...(baseline ? { baseline } : {}),
  };

  const impact = await impactFor(prepared, reported, opts.onNotice);
  return { results: reported, summary, frame, pages, warnings, notices, ...(impact === undefined ? {} : { impact }) };
}

/**
 * Whom the reported findings' pages serve (proposal 0105). Read only when a
 * finding is reported and the config declares collections, from every one of
 * them, whatever this run's inputs. Strategy's own error is said once and
 * leaves the report as it is.
 */
async function impactFor(
  prepared: PreparedRun,
  reported: readonly ValidationResult[],
  onNotice: CheckOptions["onNotice"],
): Promise<CheckImpact | undefined> {
  const { run, cwd } = prepared;
  const findings: ImpactFinding[] = reported.flatMap((result) =>
    result.errors.map((error) => ({
      page: resolve(run.base, result.file),
      file: result.file,
      severity: error.severity ?? "error",
    })),
  );
  if (findings.length === 0 || run.configFile === undefined || run.configFile.collections.length === 0) {
    return undefined;
  }
  let serving: ServingSet | undefined;
  try {
    // The spelling the run named its config by, so strategy's message names it the same way.
    serving = await loadServing({ cwd, configPath: run.configSource ?? run.configFile.path });
  } catch (error) {
    if (!(error instanceof ToolError)) throw error;
    onNotice?.(`personas and journeys left out of the report. ${error.message}`);
    return undefined;
  }
  if (serving === undefined) return undefined;
  const entries = impactOf(serving, findings);
  if (entries.length === 0) return undefined;
  const serves = new Map<string, string>();
  for (const { page, file } of findings) {
    const sentence = servesSentence(serving.pages.get(page) ?? []);
    if (sentence !== undefined) serves.set(file, sentence);
  }
  return { entries, serves };
}
