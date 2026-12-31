/**
 * `manni check`: every check the repository has set up, and nothing else.
 *
 * It owns no checks. Each one is a domain's own command core, run in process
 * with the family config handed to it, and each report is that domain's own
 * reporter's output. What this adds is the choice of what runs (`in-play.ts`),
 * the scope, and one verdict over all of it.
 *
 * Scope:
 *
 * - `all`: every in-play check over every collection, per-file and set-wide.
 *   Each domain runs bare, exactly as its own CI step would.
 * - `paths`: the per-file checks on the collection members among the paths.
 * - `changed`: the per-file checks on the git working tree's changes, plus
 *   `cite` and `strategy` set-wide. `term` runs set-wide too when a
 *   collection document changed or was removed. `graph` never runs here;
 *   only `all` checks it. A clean tree runs nothing.
 *
 * `cite` is per-file on paths and set-wide otherwise: a source edit can drift
 * any page's citation, so after a session the whole set is what is checked.
 * `strategy` never runs on paths, and runs on any change: a page's
 * `personas:` and `journeys:` mostly sit in its `{page}.meta.yaml`, which is
 * neither a document nor a collection member.
 *
 * By hand or in CI, the run also rolls every check's reported findings up by
 * the personas and journeys their pages serve (proposal 0109), through the
 * strategy domain's own roll-up. It counts what the checks reported and moves
 * no verdict.
 */
import { basename, extname, resolve } from "node:path";
import pkg from "../../../package.json" with { type: "json" };
import { ToolError, errorMessage } from "../../shared/errors.js";
import { warn } from "../../shared/warn.js";
import { palette } from "../../shared/color.js";
import { escapeWorkflowCommandMessage, escapeWorkflowCommandProperty } from "../../shared/github.js";
import type { Severity } from "../../shared/severity.js";
import type { FingerprintContext, ValidationResult } from "../../meta/index.js";
import { impactLines, impactNotice, type ImpactEntry, type ImpactFinding, type ServingSet } from "../../strategy/index.js";
import { resolveTargetSet } from "../../meta/internal.js";
import { supportedExtensions } from "../../meta/extractors/index.js";
import type { TurnCheckInput, TurnCheckResult } from "../../tracevals/commands/check.js";
import { changedFiles } from "../core/changed.js";
import { sayOnce } from "../core/said-once.js";
import type { Envelope } from "../core/envelope.js";
import {
  COMMANDS,
  DOMAINS,
  META_DEFAULTS_ONLY,
  NOT_SET_UP,
  NO_FILES,
  collectionsOf,
  labelFrom,
  listMembers,
  loadFamily,
  nothingSetUpError,
  plural,
  namesNoFiles,
  readsNothing,
  tracevalsHooks,
  type Domain,
  type Family,
} from "../core/in-play.js";
import { withSharedWalks } from "../../meta/core/load-files.js";
import { FIX_SENTENCE } from "./status.js";

export const CHECK_FORMATS = ["pretty", "json", "github", "sarif"] as const;
export type CheckFormat = (typeof CHECK_FORMATS)[number];

export type Scope =
  | { kind: "all" }
  | { kind: "paths"; paths: string[] }
  | { kind: "changed" };

export interface FamilyCheckOptions {
  /** Where paths resolve and the domains run. Default `process.cwd()`. */
  cwd?: string;
  /** `-c, --config`. */
  configPath?: string;
  scope: Scope;
  /**
   * Leave out a named path that does not exist, rather than failing on it. A
   * hook names a file the edit may have just removed.
   */
  allowMissing?: boolean;
  /** Diagnostics: the outside-every-collection notice, and the domains' own. */
  onNotice?: (message: string) => void;
  /**
   * Roll the reported findings up by the personas and journeys their pages
   * serve (proposal 0109). The CLI asks by hand, never under a hook.
   */
  impact?: boolean;
}

/** A reported finding, where it sits: an absolute file and its severity. */
export interface PlacedFinding {
  file: string;
  severity: Severity;
}

/** A check that ran. `render` is the domain's own reporter. */
export interface RanCheck {
  command: string;
  status: "pass" | "fail";
  render: (format: CheckFormat, color: boolean) => string;
  /**
   * The findings its report holds, each placed on its file (proposal 0109).
   * Always set when the check ran. Unset only on a hand-built `RanCheck`, as
   * unit tests make.
   */
  findings?: PlacedFinding[];
}

/** A check that did not run: not in play, or it could not. */
export interface NotRunCheck {
  command: string;
  status: "skipped" | "error";
  message: string;
}

export type CheckOutcome = RanCheck | NotRunCheck;

export interface FamilyCheckRun {
  status: "pass" | "fail";
  /** The collection members the per-file checks covered, labelled from `cwd`. */
  files: string[];
  checks: CheckOutcome[];
  /** The roll-up by persona and journey, worst first. Absent when empty or not asked for. */
  impact?: ImpactEntry[];
}

type Outcome =
  | { skipped: string }
  | { failed: boolean; render: (format: CheckFormat, color: boolean) => string; findings: PlacedFinding[] };

/** Every error a meta-shaped report holds, on the file its label names from the run's base. */
function fromResults(results: readonly ValidationResult[], frame: FingerprintContext): PlacedFinding[] {
  const base = frame.runBase ?? frame.base;
  return results.flatMap((r) =>
    r.errors.map((e) => ({ file: resolve(base, r.file), severity: e.severity ?? "error" })),
  );
}

interface Context {
  family: Family;
  cwd: string;
  /** The per-file inputs, or `[]` for a bare run over the collections. */
  inputs: string[];
  onNotice: (message: string) => void;
}

/**
 * Each domain's command core and reporter are imported where it runs: a hook
 * checks one page with four domains, and the other two (the RDF stack among
 * them) are worth not loading.
 */
async function runDomain(domain: Domain, ctx: Context): Promise<Outcome> {
  const { family, cwd, inputs, onNotice } = ctx;
  const configPath = family.configPath;
  switch (domain) {
    case "meta": {
      const [{ runValidate }, { render: renderMeta }] = await Promise.all([
        import("../../meta/commands/validate.js"),
        import("../../meta/reporters/index.js"),
      ]);
      const run = await runValidate({ inputs, configPath, cwd, skipDefaultOnly: true, onNotice });
      if (run.results.length === 0) {
        return { skipped: family.sections.has("meta") ? META_DEFAULTS_ONLY : NOT_SET_UP.meta };
      }
      return {
        failed: run.summary.failed > 0,
        render: (format, color) =>
          renderMeta(format, run.results, run.summary, { color, quiet: true, frame: run.frame, onNotice }),
        findings: fromResults(run.results, run.frame),
      };
    }
    case "cite": {
      const [
        { runCheck: runCite },
        { renderCheckPretty: citePretty },
        { renderCheckJson: citeJson },
        { renderCheckGithub: citeGithub },
        { renderCheckSarif: citeSarif },
      ] = await Promise.all([
        import("../../cite/commands/check.js"),
        import("../../cite/reporters/pretty.js"),
        import("../../cite/reporters/json.js"),
        import("../../cite/reporters/github.js"),
        import("../../cite/reporters/sarif.js"),
      ]);
      // This runs inside agent hooks, so it never asks another system for a page.
      // With no files named, a manifest that cites no page yet is cite not set up.
      const allowEmpty = namesNoFiles(ctx.family);
      const run = await runCite({ inputs, configPath, cwd, onNotice, offline: true, allowEmpty });
      if (!run.pages.some((p) => p.citations.length > 0 || p.findings.length > 0)) {
        return { skipped: NOT_SET_UP.cite };
      }
      return {
        failed: run.summary.failed > 0,
        findings: fromResults(run.results, run.frame),
        render: (format, color) => {
          switch (format) {
            case "pretty":
              return citePretty(run, { color, quiet: true });
            case "json":
              return citeJson(run);
            case "github":
              return citeGithub(run);
            case "sarif":
              return citeSarif(run, { onNotice });
          }
        },
      };
    }
    case "lint": {
      if (!family.sections.has("lint")) return { skipped: NOT_SET_UP.lint };
      const [{ runLint }, { render: renderLint }] = await Promise.all([
        import("../../lint/commands/lint.js"),
        import("../../lint/reporters/index.js"),
      ]);
      const run = await runLint({ inputs, configPath, cwd, onNotice });
      // SARIF locations resolve from `root`, which is where the run's labels
      // start: the config's directory for a bare run, else the working one.
      const root = inputs.length === 0 ? resolve(cwd, family.file.dir) : cwd;
      return {
        failed: run.summary.failed > 0,
        render: (format, color) => renderLint(run, format, { color, root }),
        findings: run.results.flatMap((r) =>
          r.findings.map((f) => ({ file: resolve(root, r.file), severity: f.severity })),
        ),
      };
    }
    case "docevals": {
      const [{ runRun: runDocevals }, { render: renderDocevals }, { DocevalsError }] = await Promise.all([
        import("../../docevals/commands/run.js"),
        import("../../docevals/reporters/index.js"),
        import("../../docevals/types.js"),
      ]);
      let report;
      try {
        report = await runDocevals(inputs, {
          config: configPath,
          cwd,
          deterministicOnly: true,
          generate: false,
          execution: false,
          toolVersion: pkg.version,
        });
      } catch (err) {
        if (err instanceof DocevalsError && err.code === "nothing-resolved") {
          return { skipped: NOT_SET_UP.docevals };
        }
        throw err;
      }
      return {
        failed: report.exitCode !== 0,
        render: (format, color) => renderDocevals(report, format, { color }),
        // Labels run from the working directory. An eval that errored with
        // no finding is reported on its page, as its github line is.
        findings: report.evalResults.flatMap((r) => [
          ...(r.findings ?? []).map((f) => ({ file: resolve(cwd, f.file), severity: f.severity })),
          ...(r.outcome === "error" && (r.findings ?? []).length === 0
            ? [{ file: resolve(cwd, r.file), severity: "error" as const }]
            : []),
        ]),
      };
    }
    case "term": {
      const [
        { runCheck: runTerm },
        { renderFindingsPretty: termPretty },
        { renderFindingsJson: termJson },
        { renderFindingsGithub: termGithub },
        { renderFindingsSarif: termSarif },
      ] = await Promise.all([
        import("../../term/commands/check.js"),
        import("../../term/reporters/pretty.js"),
        import("../../term/reporters/json.js"),
        import("../../term/reporters/github.js"),
        import("../../term/reporters/sarif.js"),
      ]);
      const report = await runTerm({ inputs, configPath, cwd, allowEmpty: true, onNotice });
      if (report.terms === 0) return { skipped: NOT_SET_UP.term };
      return {
        failed: report.summary.failed > 0,
        findings: fromResults(report.results, report.frame),
        render: (format, color) => {
          switch (format) {
            case "pretty":
              return termPretty(report, { color, references: true });
            case "json":
              return termJson(report);
            case "github":
              return termGithub(report);
            case "sarif":
              return termSarif(report, { onNotice });
          }
        },
      };
    }
    case "strategy": {
      const [
        { runCheck: runStrategy },
        { renderFindingsPretty: strategyPretty },
        { renderFindingsJson: strategyJson },
        { renderFindingsGithub: strategyGithub },
        { renderFindingsSarif: strategySarif },
      ] = await Promise.all([
        import("../../strategy/commands/check.js"),
        import("../../strategy/reporters/pretty.js"),
        import("../../strategy/reporters/json.js"),
        import("../../strategy/reporters/github.js"),
        import("../../strategy/reporters/sarif.js"),
      ]);
      const report = await runStrategy({ inputs, configPath, cwd, allowEmpty: true, onNotice });
      if (report.records === 0) return { skipped: NOT_SET_UP.strategy };
      return {
        failed: report.summary.failed > 0,
        findings: fromResults(report.results, report.frame),
        render: (format, color) => {
          switch (format) {
            case "pretty":
              return strategyPretty(report, { color });
            case "json":
              return strategyJson(report);
            case "github":
              return strategyGithub(report);
            case "sarif":
              return strategySarif(report, { onNotice });
          }
        },
      };
    }
    case "graph": {
      if (!family.sections.has("graph")) return { skipped: NOT_SET_UP.graph };
      const [{ buildGraph }, { runCheck: runGraph, renderCheck: renderGraph }] = await Promise.all([
        import("../../graph/commands/build.js"),
        import("../../graph/commands/check.js"),
      ]);
      const built = await buildGraph({ config: configPath, cwd });
      for (const warning of built.warnings) onNotice(warning);
      const report = await runGraph({ config: configPath, cwd, turtle: built.turtle });
      return {
        failed: report.exitCode !== 0,
        render: (format) => renderGraph(report, format),
        // A finding counts on every page responsible for it.
        findings: report.findings.flatMap((f) =>
          f.docs.map((doc) => ({ file: resolve(report.root, doc), severity: f.severity })),
        ),
      };
    }
  }
}

async function outcome(domain: Domain, ctx: Context): Promise<CheckOutcome> {
  const command = COMMANDS[domain];
  try {
    const result = await runDomain(domain, ctx);
    if ("skipped" in result) return { command, status: "skipped", message: result.skipped };
    return { command, status: result.failed ? "fail" : "pass", render: result.render, findings: result.findings };
  } catch (err) {
    return { command, status: "error", message: errorMessage(err) };
  }
}

/** A hook or a git status names files by any extension; a walk keeps the documents. */
function isDocument(label: string): boolean {
  return supportedExtensions().includes(extname(label).toLowerCase());
}

/** Every domain walks the same collections, so the run shares one walk per target set. */
export function runFamilyCheck(opts: FamilyCheckOptions): Promise<FamilyCheckRun> {
  return withSharedWalks(() => checkUnshared(opts));
}

async function checkUnshared(opts: FamilyCheckOptions): Promise<FamilyCheckRun> {
  const cwd = resolve(opts.cwd ?? process.cwd());
  const onNotice = opts.onNotice ?? ((): void => undefined);
  const family = await loadFamily(cwd, opts.configPath);
  if (family.collections.length === 0) throw nothingSetUpError();
  const isMember = (label: string): boolean => collectionsOf(family, cwd, label).length > 0;

  let files: string[];
  let domains: Domain[];
  let inputs: string[];
  switch (opts.scope.kind) {
    case "all":
      files = await listMembers(family, cwd);
      inputs = [];
      domains = [...DOMAINS];
      break;
    case "paths": {
      const { files: named } = await resolveTargetSet({
        inputs: opts.scope.paths,
        cwd,
        ...(opts.allowMissing === true ? { allowEmpty: true } : {}),
      });
      const outside = named.filter((label) => !isMember(label));
      if (outside.length > 0) {
        onNotice(`Skipped ${plural(outside.length, "file")} outside every collection: ${outside.join(", ")}`);
      }
      // A collection globbed wide holds assets too; only documents are checked.
      files = named.filter((label) => isMember(label) && isDocument(label));
      inputs = files;
      domains = files.length > 0 ? ["meta", "cite", "lint", "docevals"] : [];
      break;
    }
    case "changed": {
      const changed = await changedFiles(cwd);
      if (!changed.dirty) return { status: "pass", files: [], checks: [] };
      const memberDocuments = (paths: string[]): string[] =>
        paths.map((path) => labelFrom(cwd, path)).filter((l) => isDocument(l) && isMember(l));
      files = memberDocuments(changed.files);
      inputs = files;
      // term reads only collection documents, so a session that changed or
      // removed none of them leaves the glossary as it was. graph never runs
      // here: it is the slowest set-wide check, and its findings span pages
      // rather than the one an agent just wrote, so a bare run (CI) owns it.
      // strategy runs on any change, as cite does: a sidecar edit alone can
      // move a page's personas: or journeys:.
      const pageChanged = files.length > 0 || memberDocuments(changed.removed).length > 0;
      domains = [
        ...(files.length > 0 ? (["meta", "lint", "docevals"] as const) : []),
        "cite",
        ...(pageChanged ? (["term"] as const) : []),
        "strategy",
      ];
      break;
    }
  }

  const checks: CheckOutcome[] = [];
  for (const domain of domains) {
    if (readsNothing(family, domain)) {
      checks.push({ command: COMMANDS[domain], status: "skipped", message: NO_FILES });
      continue;
    }
    // The set-wide checks run bare, over every collection, whatever the scope.
    const setWide =
      domain === "term" ||
      domain === "strategy" ||
      domain === "graph" ||
      (domain === "cite" && opts.scope.kind !== "paths");
    checks.push(await outcome(domain, { family, cwd, inputs: setWide ? [] : inputs, onNotice }));
  }
  if (opts.scope.kind === "all" && checks.every((c) => c.status === "skipped")) {
    throw nothingSetUpError();
  }
  const impact = opts.impact === true ? await impactFor(family, cwd, checks, onNotice) : undefined;
  return {
    status: checks.some((c) => c.status === "fail") ? "fail" : "pass",
    files,
    checks,
    ...(impact === undefined ? {} : { impact }),
  };
}

/**
 * The roll-up over every check's reported findings (proposal 0109). Records
 * come from every collection, whatever the scope, and are read only when a
 * check reported a finding. A finding in a page's `{page}` manifest counts on
 * the page, and one on a file that is no page counts nowhere. Strategy's own
 * error is said once and leaves the report as it is.
 */
async function impactFor(
  family: Family,
  cwd: string,
  checks: readonly CheckOutcome[],
  onNotice: (message: string) => void,
): Promise<ImpactEntry[] | undefined> {
  const placed = checks.flatMap((c) => (isRan(c) ? (c.findings ?? []) : []));
  if (placed.length === 0) return undefined;
  const { impactOf, loadServing } = await import("../../strategy/index.js");
  let serving: ServingSet | undefined;
  try {
    // ponytail: a bare run reads the set strategy check already read, once more. Hand that set in if it costs.
    serving = await loadServing({ cwd, configPath: family.configPath });
  } catch (err) {
    if (!(err instanceof ToolError)) throw err;
    onNotice(`personas and journeys left out of the report. ${err.message}`);
    return undefined;
  }
  if (serving === undefined) return undefined;
  const set = serving;
  const findings: ImpactFinding[] = placed.flatMap((f) => {
    const page = set.pages.has(f.file) ? f.file : set.manifests.get(f.file);
    return page === undefined ? [] : [{ page, file: labelFrom(cwd, page), severity: f.severity }];
  });
  const entries = impactOf(set, findings).map((e) => ({ ...e, pages: [...e.pages].sort() }));
  return entries.length > 0 ? entries : undefined;
}

/** The exit code a run by hand ends with: 2 when a check could not run. */
export function exitCodeFor(run: FamilyCheckRun): 0 | 1 | 2 {
  if (run.checks.some((c) => c.status === "error")) return 2;
  return run.status === "fail" ? 1 : 0;
}

function isRan(check: CheckOutcome): check is RanCheck {
  return check.status === "pass" || check.status === "fail";
}

/** The first line of a message, for a one-line context. */
function firstLine(message: string): string {
  return message.split("\n", 1)[0] ?? "";
}

/**
 * What an agent is told when a check could not run. The cause is the
 * config owner's to fix, so the agent reports it rather than editing config.
 */
function couldNotCheck(command: string, files: string, message: string): string {
  return (
    `manni ${command} could not check ${files}. The cause is in manni's setup, not in the file. ` +
    `Tell the user what it says, and leave manni.config.yaml as it is.\n${message}`
  );
}

/** What an agent is handed when a hook blocks: the failing checks' reports, nothing else. */
function renderFailures(run: FamilyCheckRun): string {
  return run.checks
    .filter((c): c is RanCheck => c.status === "fail")
    .map((c) => `${c.command}\n${c.render("pretty", false)}`)
    .join("\n\n");
}

export function renderPretty(run: FamilyCheckRun, color: boolean): string {
  const blocks: string[] = [];
  for (const check of run.checks) {
    if (isRan(check)) blocks.push(`${check.command}\n${check.render("pretty", color)}`);
  }
  const notRun = run.checks.filter((c): c is NotRunCheck => !isRan(c));
  if (notRun.length > 0) {
    const width = Math.max(...notRun.map((c) => c.command.length)) + 3;
    blocks.push(
      notRun
        .map((c) => `${c.status.padEnd(9)}${c.command.padEnd(width)}${firstLine(c.message)}`)
        .join("\n"),
    );
  }
  const impact = impactBlock(run.impact, color);
  if (impact !== undefined) blocks.push(impact);
  const count = (status: CheckOutcome["status"]): number =>
    run.checks.filter((c) => c.status === status).length;
  const errors = count("error");
  blocks.push(
    `${plural(run.checks.length, "check")} over ${plural(run.files.length, "file")}: ` +
      `${String(count("fail"))} failed, ${String(count("skipped"))} skipped` +
      (errors > 0 ? `, ${String(errors)} could not run` : ""),
  );
  return blocks.join("\n\n");
}

/** The roll-up's pretty block, its heading bold on a TTY and nothing else colored. */
function impactBlock(impact: readonly ImpactEntry[] | undefined, color: boolean): string | undefined {
  const [heading, ...rows] = impactLines(impact ?? []);
  if (heading === undefined) return undefined;
  return [palette(color).bold(heading), ...rows].join("\n");
}

/** A check's JSON entry: its own report, or why there is none. */
function jsonEntry(c: CheckOutcome): object {
  if (!isRan(c)) return { command: c.command, status: c.status, message: c.message };
  try {
    return { command: c.command, status: c.status, report: JSON.parse(c.render("json", false)) as unknown };
  } catch {
    // One reporter's bad output must not take the other checks' reports with it.
    // `error` on purpose, whatever the run's own status: with no report to
    // embed, a `pass` or `fail` here would be a verdict nobody can inspect.
    // The reference documents `error` for this case too.
    return { command: c.command, status: "error", message: `${c.command} -f json printed output that is not JSON` };
  }
}

export function renderJson(run: FamilyCheckRun): string {
  return JSON.stringify(
    {
      status: run.status,
      files: run.files,
      checks: run.checks.map(jsonEntry),
      ...(run.impact === undefined ? {} : { impact: run.impact }),
    },
    null,
    2,
  );
}

export function renderGithub(run: FamilyCheckRun): string {
  // The roll-up comes first, so the cap on annotations per step never hides it.
  const notice = impactNotice(run.impact ?? []);
  const first =
    notice === undefined
      ? []
      : [
          `::notice title=${escapeWorkflowCommandProperty(notice.title)}::${escapeWorkflowCommandMessage(notice.lines.join("\n"))}`,
        ];
  return [...first, ...run.checks.filter(isRan).map((c) => c.render("github", false))]
    .filter((text) => text.length > 0)
    .join("\n");
}

interface SarifRun {
  automationDetails?: { id: string };
  invocations?: unknown[];
  [key: string]: unknown;
}

interface SarifNotification {
  level: "note" | "error";
  message: { text: string };
}

/**
 * One SARIF 2.1.0 log for the whole run. Each check that ran contributes its
 * domain's own runs, each under the category `manni/<domain>/`: meta, cite,
 * term and strategy share the driver `manni`, so the category is what tells
 * them apart.
 * A last `manni-check` run, with no results, names the checks that were
 * skipped or could not run. A check that could not run gets no run of its
 * own: an empty run would tell code scanning every open alert in its
 * category is fixed.
 */
export function renderSarif(run: FamilyCheckRun): string {
  const runs: SarifRun[] = [];
  const notifications: SarifNotification[] = [];
  const say = (level: SarifNotification["level"], text: string): void => {
    notifications.push({ level, message: { text } });
  };
  for (const c of run.checks) {
    if (!isRan(c)) {
      if (c.status === "skipped") say("note", `${c.command} skipped: ${c.message}.`);
      else say("error", `${c.command} could not run: ${c.message}`);
      continue;
    }
    const domain = c.command.split(" ", 1)[0] ?? c.command;
    let own: SarifRun[];
    try {
      // Parsed output is untrusted: `runs` may be missing or not an array. An
      // empty `runs` would drop the domain from the log without a word, so it
      // counts as bad output too.
      const runs = (JSON.parse(c.render("sarif", false)) as { runs?: unknown }).runs;
      if (!Array.isArray(runs) || runs.length === 0) throw new TypeError("no runs");
      own = runs as SarifRun[];
    } catch {
      // As in JSON: one reporter's bad output must not take the others with it.
      say("error", `${c.command} -f sarif printed output that is not SARIF.`);
      continue;
    }
    for (const r of own) {
      runs.push({
        ...r,
        automationDetails: { id: `manni/${domain}/` },
        invocations: r.invocations ?? [{ executionSuccessful: true }],
      });
    }
  }
  runs.push({
    tool: {
      driver: {
        name: "manni-check",
        version: pkg.version,
        informationUri: "https://hawkeyexl.github.io/manni/family/reference/cli/",
      },
    },
    automationDetails: { id: "manni/check/" },
    invocations: [
      {
        executionSuccessful: !notifications.some((n) => n.level === "error"),
        ...(notifications.length > 0 ? { toolExecutionNotifications: notifications } : {}),
      },
    ],
    results: [],
    ...(run.impact === undefined ? {} : { properties: { impact: run.impact } }),
  });
  return JSON.stringify(
    { $schema: "https://json.schemastore.org/sarif-2.1.0.json", version: "2.1.0", runs },
    null,
    2,
  );
}

export function render(run: FamilyCheckRun, format: CheckFormat, color: boolean): string {
  switch (format) {
    case "pretty":
      return renderPretty(run, color);
    case "json":
      return renderJson(run);
    case "github":
      return renderGithub(run);
    case "sarif":
      return renderSarif(run);
  }
}

/** What a hook command ends with: its exit code, and what it prints where. */
export interface HookReply {
  exitCode: 0 | 2;
  stdout?: string;
  stderr?: string;
}

/** The PostToolUse tools whose edit `check` answers. */
export const EDIT_TOOLS: readonly string[] = ["Edit", "Write", "MultiEdit", "NotebookEdit"];

/**
 * The hook protocol's answer to a run. Never exit 2 for a check that could
 * not run: 2 means "block" to Claude Code, and an operational error is not
 * the agent's to fix.
 */
export function hookReply(run: FamilyCheckRun, envelope: Envelope): HookReply {
  const failed = run.status === "fail";
  if (envelope.event === "PostToolUse") {
    const files = run.files.join(", ");
    if (failed) {
      return {
        exitCode: 2,
        stderr: `manni found errors in ${files}. Fix them before you continue. ${FIX_SENTENCE}\n\n${renderFailures(run)}\n`,
      };
    }
    const errors = run.checks.filter((c): c is NotRunCheck => c.status === "error");
    if (errors.length === 0) return { exitCode: 0 };
    const additionalContext = errors.map((c) => couldNotCheck(c.command, files, c.message)).join("\n");
    return {
      exitCode: 0,
      stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } })}\n`,
    };
  }
  if (envelope.event === "Stop") return turnReply(run, undefined, envelope);
  return { exitCode: 0 };
}

/** What tracevals found in the turn a Stop or SubagentStop ended, for the reply. */
export interface TurnVerdict {
  /** Rules broken with a confident verdict: how many, the report, the trace judged. */
  broken?: { rules: number; report: string; trace: string };
  /** A skip not yet said this session. */
  skipMessage?: string;
}

/**
 * The reply to a Stop or a SubagentStop: 0078's file checks first, then the
 * turn. One block carries both reasons; after the repair pass, one message
 * carries both sentences. Always exit 0, as 0078's Stop is.
 */
export function turnReply(
  run: FamilyCheckRun | undefined,
  turn: TurnVerdict | undefined,
  envelope: Envelope,
): HookReply {
  const reasons: string[] = [];
  const messages: string[] = [];
  if (run?.status === "fail") {
    if (envelope.stopHookActive) {
      messages.push("manni still reports errors after one repair pass. Run manni check to see them.");
    } else {
      reasons.push(
        `manni found errors in the files you changed. Fix them, then finish. ${FIX_SENTENCE}\n\n${renderFailures(run)}`,
      );
    }
  }
  if (turn?.broken !== undefined) {
    const { rules, report, trace } = turn.broken;
    if (envelope.stopHookActive) {
      messages.push(
        `tracevals still finds broken rules after one repair pass. Run manni tracevals check ${trace} to see them.`,
      );
    } else {
      reasons.push(
        `This turn broke ${plural(rules, "rule")} from the files and requests that governed it. ` +
          `Fix the work, or say why the rule does not apply here, then finish.\n\n${report}`,
      );
    }
  }
  if (turn?.skipMessage !== undefined) messages.push(turn.skipMessage);
  if (reasons.length === 0 && messages.length === 0) return { exitCode: 0 };
  const reply = {
    ...(reasons.length > 0 ? { decision: "block", reason: reasons.join("\n\n") } : {}),
    ...(messages.length > 0 ? { systemMessage: messages.join(" ") } : {}),
  };
  return { exitCode: 0, stdout: `${JSON.stringify(reply)}\n` };
}

/** Test seams `checkTurn` takes; production builds each from config. */
export type TurnSeams = Partial<Pick<TurnCheckInput, "judge" | "extractor" | "localModels" | "env">>;

/**
 * Judge the turn a Stop or SubagentStop ended, with every gate of proposal
 * 0079. Silent (`undefined`) when the hooks are off (`MANNI_TRACEVALS_HOOKS`
 * is not 1) or tracevals is not in play, the turn is clean
 * or only needs review, a skip was already said this session, or the run
 * could not happen: an operational failure is not the agent's to fix.
 */
export async function runTurnCheck(
  envelope: Envelope,
  cwd: string,
  seams: TurnSeams = {},
): Promise<TurnVerdict | undefined> {
  // Off unless this user turned it on: nothing loads and no transcript is read.
  if (!tracevalsHooks(seams.env)) return undefined;
  const subagent = envelope.event === "SubagentStop";
  const judged = subagent ? envelope.agentTranscriptPath : envelope.transcriptPath;
  if (judged === undefined) return undefined;
  const trace = resolve(cwd, judged);
  const sessionId = envelope.sessionId ?? basename(trace, ".jsonl");
  let result: TurnCheckResult;
  let renderTurn: (typeof import("../../tracevals/reporters/runtime.js"))["renderCheck"];
  try {
    // Loaded here, as every domain is, so a run that never judges a turn never
    // loads tracevals.
    const [{ checkTurn }, reporters] = await Promise.all([
      import("../../tracevals/commands/check.js"),
      import("../../tracevals/reporters/runtime.js"),
    ]);
    renderTurn = reporters.renderCheck;
    result = await checkTurn({
      transcriptPath: resolve(cwd, envelope.transcriptPath ?? judged),
      ...(subagent ? { agentTranscriptPath: trace } : {}),
      ...(subagent && envelope.agentId !== undefined ? { agentId: envelope.agentId } : {}),
      ...(subagent && envelope.agentType !== undefined ? { agentType: envelope.agentType } : {}),
      ...(envelope.lastAssistantMessage !== undefined
        ? { lastAssistantMessage: envelope.lastAssistantMessage }
        : {}),
      sessionId,
      cwd,
      inLoop: true,
      ...seams,
    });
  } catch (err) {
    // An operational failure is not the agent's to fix, so it stays silent, as
    // 0078's Stop failures do. Anything else is a bug: say so on stderr, which
    // a hook that exits 0 sends to the debug log, and still never block.
    if (!(err instanceof ToolError)) warn(`the turn check failed unexpectedly: ${errorMessage(err)}`);
    return undefined;
  }
  const { skipped } = result;
  if (skipped?.message !== undefined) {
    return sayOnce(cwd, sessionId, skipped.gate) ? { skipMessage: skipped.message } : undefined;
  }
  if (result.exitCode !== 1 || result.report === undefined) return undefined;
  return {
    broken: {
      rules: result.report.summary.fail,
      report: renderTurn(result.report, { color: false }),
      trace: judged,
    },
  };
}

/** The reply when the run itself could not happen, under a hook. */
export function hookFailure(message: string, envelope: Envelope, file: string | undefined): HookReply {
  if (envelope.event !== "PostToolUse" || file === undefined) return { exitCode: 0 };
  const additionalContext = couldNotCheck("check", file, message);
  return {
    exitCode: 0,
    stdout: `${JSON.stringify({ hookSpecificOutput: { hookEventName: "PostToolUse", additionalContext } })}\n`,
  };
}
