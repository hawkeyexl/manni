/**
 * The `term` domain's commander program. Mounted by `src/cli.ts` under
 * `manni term`; no entry point of its own. Grammar per proposal 0034: the verbs
 * are `list`, `get`, `check`, `lint`, `write`, `fill` and `formats`, and there
 * is no default subcommand.
 *
 * Follows clig.dev as the family does: primary output to stdout, diagnostics
 * and notices to stderr, colour only on a TTY and never under
 * `NO_COLOR`/`--no-color`, exit `0` clean, `1` an error-severity finding or a
 * `--check` that found drift, `2` operational/usage.
 */
import { Command } from "commander";
import pkg from "../../package.json" with { type: "json" };
import { readStdin, splitList, withInputs as withSharedInputs } from "../shared/cli-options.js";
import { shouldColor } from "../shared/color.js";
import { fail } from "../shared/run.js";
import { notice } from "../shared/warn.js";
import { OMITTED_WHEN_CLEAN, STDIN_TOKEN } from "../meta/internal.js";
import { runCheck } from "./commands/check.js";
import { FILL_FORMATS, runFill } from "./commands/fill.js";
import { FINDING_FORMATS, type FindingFormat, type TermReport } from "./commands/findings.js";
import { FORMATS_FORMATS, listFormats } from "./commands/formats.js";
import { GET_FORMATS, runGet } from "./commands/get.js";
import { runLint } from "./commands/lint.js";
import { LIST_FORMATS, runList } from "./commands/list.js";
import { formatChoice, type TermCommandOptions } from "./commands/run.js";
import { runWrite, writeFormats } from "./commands/write.js";
import type { TermSort } from "./core/writers/merge.js";
import { renderListCsv } from "./reporters/csv.js";
import { renderFindingsGithub } from "./reporters/github.js";
import { renderFindingsJson, renderFormatsJson, renderGetJson, renderListJson } from "./reporters/json.js";
import { renderFindingsJunit } from "./reporters/junit.js";
import {
  renderFindingsPretty,
  renderFormatsPretty,
  renderGetPretty,
  renderListPretty,
  renderValeWiring,
  renderWritePretty,
} from "./reporters/pretty.js";
import { renderFindingsSarif } from "./reporters/sarif.js";
import { renderFillJson, renderFillPretty } from "./reporters/fill.js";
import { LOCAL_FLAG_HELP } from "../shared/providers.js";
import { TermError } from "./errors.js";

/** What commander hands every verb that reads terms. */
interface InputCliOptions {
  as?: string;
  /** `--ext <list>`, comma-separated and given once. */
  ext?: string;
  /** `--exclude <glob>`, repeatable; commander's default value is `[]`. */
  exclude: string[];
  /** `--allow-empty`. */
  allowEmpty?: boolean;
  /** `--no-gitignore`: `false` when given. */
  gitignore: boolean;
  /** `--collection <name>`, repeatable; commander's default value is `[]`. */
  collection: string[];
  config?: string;
  /** `--no-color`: `false` when given. */
  color: boolean;
}

interface FormatCliOptions extends InputCliOptions {
  format: string;
}

interface CheckCliOptions extends FormatCliOptions {
  baseline?: boolean;
}

interface WriteCliOptions extends InputCliOptions {
  format?: string;
  out?: string;
  check?: boolean;
  dryRun?: boolean;
  sort?: string;
  projectSubset?: string;
}

interface FillCliOptions extends InputCliOptions {
  format: string;
  out?: string;
  crawl?: boolean;
  offline?: boolean;
  provider?: string;
  model?: string;
  local?: boolean;
  confidence?: number;
  maxTurns?: number;
  chunkChars?: number;
  /** `--no-cache`: `false` when given. */
  cache: boolean;
  dryRun?: boolean;
}

/** A numeric flag in range, or the refusal. `parseFloat("abc")` is NaN, which no range check catches. */
function numeric(name: string, value: number | undefined, min: number, max: number, integer = false): void {
  if (value === undefined) return;
  if (!Number.isFinite(value) || value < min || value > max || (integer && !Number.isInteger(value))) {
    const kind = integer ? "a whole number" : "a number";
    throw new TermError(`${name} must be ${kind} between ${String(min)} and ${String(max)}, got ${String(value)}.`);
  }
}

/** Colour for a verb's pretty output: off under `--no-color` or `NO_COLOR`, on only for a TTY. */
function colorFor(options: InputCliOptions): boolean {
  return shouldColor({ noColor: !options.color, isTTY: process.stdout.isTTY });
}

/** The core's shared options from commander's, with stdin read once when `-` is among the paths. */
async function coreOptions(paths: string[], options: InputCliOptions): Promise<TermCommandOptions> {
  return {
    inputs: paths,
    ...(paths.includes(STDIN_TOKEN) ? { stdin: await readStdin() } : {}),
    ...(options.as === undefined ? {} : { as: options.as }),
    ...(options.ext === undefined ? {} : { exts: splitList(options.ext) }),
    exclude: options.exclude,
    collection: options.collection,
    ...(options.allowEmpty === true ? { allowEmpty: true } : {}),
    ...(options.gitignore ? {} : { noGitignore: true }),
    ...(options.config === undefined ? {} : { configPath: options.config }),
    onNotice: notice,
  };
}

/** The shared input flags, with term's noun for an empty set. */
function withInputs(command: Command): Command {
  return withSharedInputs(command, "no terms");
}

function print(text: string): void {
  process.stdout.write(`${text}\n`);
}

function renderFindings(report: TermReport, format: FindingFormat, options: InputCliOptions, references: boolean): void {
  let text: string;
  switch (format) {
    case "pretty":
      text = renderFindingsPretty(report, { color: colorFor(options), references });
      break;
    case "json":
      text = renderFindingsJson(report);
      break;
    case "github":
      text = renderFindingsGithub(report);
      break;
    case "sarif":
      text = renderFindingsSarif(report, { onNotice: notice });
      break;
    case "junit":
      text = renderFindingsJunit(report);
      break;
  }
  if (text.length > 0 || !OMITTED_WHEN_CLEAN.has(format)) print(text);
  process.exitCode = report.summary.failed > 0 ? 1 : 0;
}

export function buildProgram(): Command {
  const program = new Command();
  program
    .name("term")
    .description("Check, lint and render a docset's terms and the references into them.")
    .version(pkg.version, "-V, --version")
    // A pointer, not the whole help screen: the message that precedes it
    // already names the offending flag.
    .showHelpAfterError("(add --help for usage)")
    // MUST come before the `.command()` calls below: commander copies the exit
    // callback into each subcommand by value when the subcommand is created.
    .exitOverride();

  withInputs(
    program
      .command("list")
      .description("List the resolved entries")
      .argument("[paths...]", "files, directories, or globs to read (use - for stdin)"),
  )
    .option("-f, --format <format>", `output: ${LIST_FORMATS.join(" | ")}`, "pretty")
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni term list                       # every collection",
        "  manni term list docs/terms/           # one directory",
        "  manni term list -f csv | head -2      # for a script",
      ].join("\n"),
    )
    .action(async (paths: string[], options: FormatCliOptions) => {
      try {
        const format = formatChoice(options.format, LIST_FORMATS);
        const { terms } = await runList(await coreOptions(paths, options));
        print(format === "json" ? renderListJson(terms) : format === "csv" ? renderListCsv(terms) : renderListPretty(terms));
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  withInputs(
    program
      .command("get")
      .description("Show one entry")
      .argument("<term>", "the entry's id, or its label or an alt-label in any case")
      .argument("[paths...]", "files, directories, or globs to read (use - for stdin)"),
  )
    .option("-f, --format <format>", `output: ${GET_FORMATS.join(" | ")}`, "pretty")
    .addHelpText(
      "after",
      ["", "Examples:", "  manni term get progressive-lens", '  manni term get "progressive lens" -f json'].join("\n"),
    )
    .action(async (term: string, paths: string[], options: FormatCliOptions) => {
      try {
        const format = formatChoice(options.format, GET_FORMATS);
        const found = await runGet({ ...(await coreOptions(paths, options)), term });
        print(
          format === "json"
            ? renderGetJson(found.term)
            : renderGetPretty(found.term, { color: colorFor(options), others: found.others }),
        );
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  withInputs(
    program
      .command("check")
      .description("Check the set and every reference into it")
      .argument("[paths...]", "files, directories, or globs to read (use - for stdin)"),
  )
    .option("-f, --format <format>", `output: ${FINDING_FORMATS.join(" | ")}`, "pretty")
    .option("--baseline", "record the findings on the first run; after that, fail only on new ones")
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni term check                      # every collection",
        "  manni term check -f github            # CI annotations",
        "  manni term check --baseline           # ramp in on an existing docset",
      ].join("\n"),
    )
    .action(async (paths: string[], options: CheckCliOptions) => {
      try {
        const format = formatChoice(options.format, FINDING_FORMATS);
        const report = await runCheck({
          ...(await coreOptions(paths, options)),
          ...(options.baseline === true ? { baseline: true } : {}),
        });
        renderFindings(report, format, options, true);
      } catch (err) {
        fail(err);
      }
    });

  withInputs(
    program
      .command("lint")
      .description("Run Vale over the definitions")
      .argument("[paths...]", "files, directories, or globs to read (use - for stdin)"),
  )
    .option("-f, --format <format>", `output: ${FINDING_FORMATS.join(" | ")}`, "pretty")
    .addHelpText(
      "after",
      ["", "Examples:", "  manni term lint", "  manni term lint -f github"].join("\n"),
    )
    .action(async (paths: string[], options: FormatCliOptions) => {
      try {
        const format = formatChoice(options.format, FINDING_FORMATS);
        const report = await runLint(await coreOptions(paths, options));
        renderFindings(report, format, options, false);
      } catch (err) {
        fail(err);
      }
    });

  withInputs(
    program
      .command("write")
      .description("Write the set back, or render it elsewhere")
      .argument("[paths...]", "files, directories, or globs to read (use - for stdin)"),
  )
    .option("-f, --format <format>", `render as: ${writeFormats().join(" | ")} (default: each entry's own, in place)`)
    .option("-o, --out <path>", "file or directory to render into; a trailing / means a directory")
    .option("--check", "write nothing; exit 1 when the target differs from the render")
    .option("--dry-run", "write nothing; print what would change")
    .option("--sort <order>", "entry order for -f: label | file (default: label)")
    .option(
      "--project-subset <name>",
      "write only entries for this project subset, plus entries with none (needs -f)",
    )
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni term write                            # each entry back to its source",
        "  manni term write -f json -o build/terms.json",
        "  manni term write -f markdown -o glossary.md --sort file   # in file order",
        "  manni term write -f vale                    # into Vale's styles directory",
        "  manni term write -f vale --check            # keep the style in step",
        "  manni term write -f vale --project-subset api-docs   # one collection's terms",
      ].join("\n"),
    )
    .action(async (paths: string[], options: WriteCliOptions) => {
      try {
        const report = await runWrite({
          ...(await coreOptions(paths, options)),
          ...(options.format === undefined ? {} : { format: options.format }),
          ...(options.out === undefined ? {} : { out: options.out }),
          ...(options.check === true ? { check: true } : {}),
          ...(options.dryRun === true ? { dryRun: true } : {}),
          // runWrite refuses a value outside TERM_SORTS.
          ...(options.sort === undefined ? {} : { sort: options.sort as TermSort }),
          ...(options.projectSubset === undefined ? {} : { projectSubset: options.projectSubset }),
        });
        print(renderWritePretty(report));
        if (report.wiring !== undefined) process.stderr.write(`${renderValeWiring(report.wiring)}\n`);
        process.exitCode = report.check && report.changes.length > 0 ? 1 : 0;
      } catch (err) {
        fail(err);
      }
    });

  withInputs(
    program
      .command("fill")
      .description("Create term pages for the concepts pages name, and draft missing definitions")
      .argument("[paths...]", "files, directories, or globs to read (use - for stdin)"),
  )
    .option("-o, --out <dir>", "directory for new term pages")
    .option("--crawl", "also ask the model for terms that page bodies and keywords use")
    .option("--offline", "no network egress: only a model already downloaded, never a remote provider")
    .option("--provider <name>", "provider: auto (default), anthropic, openai, claude-cli, llama-cpp")
    .option("--model <model>", "model override; needs a named provider, from here or config")
    .option("--local", LOCAL_FLAG_HELP)
    .option("--confidence <n>", "minimum confidence to write a definition (0-1)", parseFloat)
    .option("--max-turns <n>", "stop after this many inference calls", parseFloat)
    .option("--chunk-chars <n>", "characters of page per call under --crawl (default 12000)", parseFloat)
    .option("--no-cache", "bypass the answer cache")
    .option("--dry-run", "write nothing; print what would change")
    .option("-f, --format <format>", `output: ${FILL_FORMATS.join(" | ")}`, "pretty")
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni term fill --offline --dry-run         # what is missing, nothing sent",
        "  manni term fill                             # pages and drafted definitions",
        "  manni term fill --crawl -o docs/glossary/   # terms no metadata named",
        "  manni term fill --dry-run -f json           # for a script",
      ].join("\n"),
    )
    .action(async (paths: string[], options: FillCliOptions) => {
      try {
        const format = formatChoice(options.format, FILL_FORMATS);
        numeric("--confidence", options.confidence, 0, 1);
        numeric("--max-turns", options.maxTurns, 1, Number.MAX_SAFE_INTEGER, true);
        numeric("--chunk-chars", options.chunkChars, 1, Number.MAX_SAFE_INTEGER, true);
        const report = await runFill({
          ...(await coreOptions(paths, options)),
          ...(options.out === undefined ? {} : { out: options.out }),
          ...(options.crawl === true ? { crawl: true } : {}),
          ...(options.offline === true ? { offline: true } : {}),
          ...(options.provider === undefined ? {} : { provider: options.provider }),
          ...(options.model === undefined ? {} : { model: options.model }),
          ...(options.local === true ? { local: true } : {}),
          ...(options.confidence === undefined ? {} : { confidence: options.confidence }),
          ...(options.maxTurns === undefined ? {} : { maxTurns: options.maxTurns }),
          ...(options.chunkChars === undefined ? {} : { chunkChars: options.chunkChars }),
          ...(options.cache ? {} : { noCache: true }),
          ...(options.dryRun === true ? { dryRun: true } : {}),
        });
        print(format === "json" ? renderFillJson(report) : renderFillPretty(report));
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  program
    .command("formats")
    .description("List the constructs read and written, per format")
    .option("-f, --format <format>", `output: ${FORMATS_FORMATS.join(" | ")}`, "pretty")
    .action((options: { format: string }) => {
      try {
        const format = formatChoice(options.format, FORMATS_FORMATS);
        const rows = listFormats();
        print(format === "json" ? renderFormatsJson(rows) : renderFormatsPretty(rows));
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  return program;
}
