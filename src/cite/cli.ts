/**
 * The `cite` domain's commander program. Mounted by `src/cli.ts` under
 * `manni cite`; no entry point of its own. Grammar per proposal 0034: verbs are
 * `check`, `add`, `update`, `remove`, `history`; there is no default subcommand.
 *
 * Follows clig.dev as meta's does: primary output to stdout, diagnostics to
 * stderr, colour only on a TTY and never under `NO_COLOR`/`--no-color`, exit
 * `0` clean, `1` an error-severity finding, `2` operational/usage.
 */
import { Command, Option } from "commander";
import pkg from "../../package.json" with { type: "json" };
import {
  collect,
  configOption,
  explicitFalse,
  readStdin,
  reportConfig,
  splitList,
} from "../shared/cli-options.js";
import { shouldColor } from "../shared/color.js";
import { splitPageArgument as splitSharedPageArgument } from "../shared/pin.js";
import { terminalConfirm } from "../shared/prompt.js";
import { fail } from "../shared/run.js";
import { notice } from "../shared/warn.js";
import {
  COMMON_FORMAT_LIST,
  OMITTED_WHEN_CLEAN,
  REPORT_FORMAT_LIST,
  STDIN_TOKEN,
  isMachineFormat,
} from "../meta/internal.js";
import { REPORT_FORMATS, isReportFormat } from "../meta/index.js";
import { runAdd } from "./commands/add.js";
import { runCheck } from "./commands/check.js";
import { runHistory } from "./commands/history.js";
import { runRemove } from "./commands/remove.js";
import { runShow } from "./commands/show.js";
import { runUpdate } from "./commands/update.js";
import { parseRepoFlags } from "./core/config.js";
import { CiteError, asCiteError } from "./errors.js";
import { spellSource } from "./core/range.js";
import { shortCommit, shortLine, shortPin, shortSrc } from "./core/spell.js";
import { renderCheckGithub } from "./reporters/github.js";
import { renderCheckJson, renderHistoryJson, renderRemoveJson, renderShowJson, renderUpdateJson } from "./reporters/json.js";
import { renderCheckJunit } from "./reporters/junit.js";
import {
  renderCheckPretty,
  renderHistoryPretty,
  renderRemovePretty,
  renderShowPretty,
  renderUpdatePretty,
} from "./reporters/pretty.js";
import { renderCheckSarif } from "./reporters/sarif.js";
import type { AddResult, PageLines } from "./types.js";

const UPDATE_FORMATS = ["pretty", "json"] as const;
type UpdateFormat = (typeof UPDATE_FORMATS)[number];
/** The same two `update` has: a removal is a write, and writes report alike. */
const REMOVE_FORMATS = UPDATE_FORMATS;
type RemoveFormat = UpdateFormat;
/** The same two for a file's lines. */
const SHOW_FORMATS = UPDATE_FORMATS;
/** The same two again: a window is not a finding, so the finding sinks are left out. */
const HISTORY_FORMATS = UPDATE_FORMATS;

function isHistoryFormat(value: string): value is UpdateFormat {
  return (HISTORY_FORMATS as readonly string[]).includes(value);
}

/**
 * Whether `command`'s output gets colour: this domain's `--no-color` and
 * `NO_COLOR` turn it off, and otherwise only a TTY turns it on
 * (`shouldColor`). `isTTY` is passed uncoerced: Node leaves it undefined off
 * a terminal, never false, and `shouldColor` reads a missing one as "not a
 * terminal".
 */
export function colorFor(
  command: Command,
  isTTY: boolean | undefined,
  env?: NodeJS.ProcessEnv,
): boolean {
  // commander maps --no-color to opts.color === false, on the command that
  // declares it.
  const noColor = colorOwner(command).opts().color === false;
  return shouldColor({ noColor, isTTY, env });
}

/**
 * The nearest command, this one or an ancestor, that declares `--no-color`:
 * the `cite` program, wherever it is mounted. Not the root: under the
 * umbrella that is `manni`, which has no `--no-color` of its own.
 */
function colorOwner(command: Command): Command {
  for (let c: Command | null = command; c !== null; c = c.parent) {
    if (c.options.some((o) => o.long === "--no-color")) return c;
  }
  return command;
}

function isUpdateFormat(value: string): value is UpdateFormat {
  return (UPDATE_FORMATS as readonly string[]).includes(value);
}

function isRemoveFormat(value: string): value is RemoveFormat {
  return (REMOVE_FORMATS as readonly string[]).includes(value);
}

/**
 * Commander hands an `.action()` callback an untyped bag of option values, so
 * each subcommand declares the shape it actually reads. The `--no-<thing>`
 * flags are `boolean` and never `undefined`: commander supplies `true` when
 * the flag is absent, which is its default and not a choice, so only the
 * explicit `false` travels to the core (`explicitFalse`).
 */
interface InputCliOptions {
  /** `--collection <name>`, repeatable; commander's default value is `[]`. */
  collection: string[];
  /** `--ext <list>`; the command splits it. */
  ext?: string;
  /** `--exclude <glob>`, repeatable; commander's default value is `[]`. */
  exclude: string[];
  /** `--as <format>`: force an extractor. */
  as?: string;
  /**
   * `-c, --config <path>` and `--no-config` share one commander attribute:
   * `undefined` with neither flag, the path with `-c`, `false` with
   * `--no-config`. Split by `configOption`.
   */
  config?: string | boolean;
  allowEmpty?: boolean;
  /** `--no-gitignore`. */
  gitignore: boolean;
  /** `--root <dir>`: where `src:` paths resolve from. */
  root?: string;
}

interface CheckCliOptions extends InputCliOptions {
  /** `-f, --format <format>`. Always a string: the declaration has a default. */
  format: string;
  quiet?: boolean;
  /**
   * `--baseline [path]` / `--no-baseline`, the same three-state split as
   * `config`: absent leaves the config in charge, a string names a file, `true`
   * is a bare `--baseline` (the default path), `false` is `--no-baseline`.
   */
  baseline?: string | boolean;
  /** `--write-baseline [path]`; `true` for the bare flag. */
  writeBaseline?: string | boolean;
  /** `--no-check-sources`. */
  checkSources: boolean;
  offline?: boolean;
  showDiff?: boolean;
  reveal?: boolean;
  /** `--repo <name=dir>`, repeatable; commander's default value is `[]`. */
  repo: string[];
}

interface AddCliOptions {
  id?: string;
  marker?: boolean;
  quote?: boolean;
  /** `--encrypt`, or `false` for `--no-encrypt`. */
  encrypt?: boolean;
  /** `--encrypt-claim`. */
  encryptClaim?: boolean;
  /** `--no-commit-sha`. */
  commitSha: boolean;
  dryRun?: boolean;
  as?: string;
  root?: string;
  /** `--repo <name=dir>`, repeatable; commander's default value is `[]`. */
  repo: string[];
  config?: string | boolean;
}

interface RemoveCliOptions extends Omit<InputCliOptions, "root"> {
  /** `--only <id>`, repeatable; commander's default value is `[]`. */
  only: string[];
  dryRun?: boolean;
  format: string;
}

interface ShowCliOptions {
  as?: string;
  config?: string | boolean;
  format: string;
}

interface HistoryCliOptions extends InputCliOptions {
  /** `--newer-than <duration>`; the core parses it. */
  newerThan?: string;
  format: string;
}

interface UpdateCliOptions extends InputCliOptions {
  /** `--no-check-sources`: declared so the refusal names the flag rather than commander rejecting it. */
  checkSources: boolean;
  offline?: boolean;
  accept?: boolean;
  recommit?: boolean;
  /** `--only <id>`, repeatable; commander's default value is `[]`. */
  only: string[];
  dryRun?: boolean;
  format: string;
  /** `--repo <name=dir>`, repeatable; commander's default value is `[]`. */
  repo: string[];
}

/**
 * Split `docs/limits.md:9` or `docs/limits.md:14-18` into the page and the
 * claim's lines, under cite's error contract. The parsing is the shared pin
 * engine's (`splitPageArgument` in `src/shared/pin.ts`).
 */
export function splitPageArgument(arg: string): { page: string; lines?: PageLines } {
  return asCiteError(() => splitSharedPageArgument(arg));
}

/** `line 9`, or `lines 14-18` for a range. */
function spellAt(lines: PageLines, noun = "line"): string {
  return lines.start === lines.end
    ? `${noun} ${String(lines.start)}`
    : `${noun}s ${String(lines.start)}-${String(lines.end)}`;
}

/**
 * What `add` says on success. One sentence composed from the result: what was
 * added, where it went, and what each end is pinned to. Lines are the page's
 * own, after the write. The source is spelled as it was written to the page,
 * abbreviated when it is a ciphertext, and quoted with its first pinned line
 * where the result carries one.
 */
export function addMessage(result: AddResult): string {
  const { citation, claimLines } = result;
  const claim = citation.claim;
  const name = citation.id ?? (claim === undefined ? "a bare pin" : "an entry");
  const src = shortSrc(spellSource(citation.source));
  const commit = citation.source["commit-sha"];
  const quoted = result.sourceLine === undefined ? "" : shortLine(result.sourceLine);
  const line = quoted === "" ? "" : ` "${quoted}"`;
  const pin = `${src}${line}, ${shortPin(citation.source.integrity)}, ${commit === undefined ? "no commit" : shortCommit(commit)}`;
  // Where it went: the page's own frontmatter, or the manifest that owns the
  // page's citations, at the line the entry now sits on.
  const where =
    result.manifest === undefined
      ? "frontmatter"
      : `${result.manifest.file}:${String(result.manifest.line)}`;
  const head = `${result.file}: added ${name} to ${where}`;

  if (result.markerLine !== undefined) {
    const at =
      claimLines === undefined ? "" : `, claim pinned at ${spellAt(claimLines)}`;
    const wrote =
      result.markerAdopted === true
        ? "adopted the marker at line"
        : result.markerJoined === true
          ? "joined the marker at line"
          : "marker at line";
    const marked = `${head}; ${wrote} ${String(result.markerLine)}${at}`;
    if (claim === undefined) return marked;
    if (citation.quote === true) return `${marked} (a block that reproduces ${src})`;
    return `${marked} (${shortPin(claim.integrity)}; source ${pin})`;
  }
  // A metadata value is placed by its pointer, not by lines (0108).
  if (claim?.pointer !== undefined) {
    return `${head} (claim at ${claim.pointer}, ${shortPin(claim.integrity)}; source ${pin})`;
  }
  if (claim === undefined || claimLines === undefined) {
    return `${head} (source ${pin})`;
  }
  if (citation.quote === true) {
    return `${head} (claim ${spellAt(claimLines, "line")}, a block that reproduces ${src})`;
  }
  return `${head} (claim at ${spellAt(claimLines)}, ${shortPin(claim.integrity)}; source ${pin})`;
}

export function buildProgram(): Command {
  const program = new Command();
  program
    .name("cite")
    .description(
      "Track citations from doc claims to source lines and check them for drift.",
    )
    .version(pkg.version, "-V, --version")
    .option("--no-color", "disable colored output")
    // A pointer, not the whole help screen: the message that precedes it
    // already names the offending flag.
    .showHelpAfterError("(add --help for usage)")
    // MUST come before the `.command()` calls below. `copyInheritedSettings`
    // copies `_exitCallback` by value at subcommand-creation time, so an
    // `exitOverride()` installed afterwards leaves every subcommand still
    // calling `process.exit(1)`.
    .exitOverride();

  program
    .command("check")
    .description("Check every citation in the given pages against its source")
    .argument(
      "[paths...]",
      "files, directories, globs, or pages in another system, as confluence:<id> or the page's address, to check (use - for stdin)",
    )
    .option(
      "--collection <name>",
      "configured collection to run over; repeatable",
      collect,
      [],
    )
    .option("--ext <list>", "comma-separated extensions for directory walks")
    .option("--exclude <glob>", "glob to exclude; repeatable", collect, [])
    .option("--as <format>", "force an input format for every input")
    .option(
      "-f, --format <format>",
      `output: ${REPORT_FORMATS.join(" | ")}`,
      "pretty",
    )
    .option("-c, --config <path>", "path to a manni config file")
    .option("--no-config", "ignore any discovered config file")
    .option("-q, --quiet", "in pretty output, hide current citations and clean files")
    .option("--allow-empty", "treat zero matched files as success")
    .option("--no-gitignore", "check files .gitignore covers")
    // No `defaultValue` and no `.preset()`, for the reasons meta's validate
    // gives: a bare flag must stay distinguishable from a typed path.
    .addOption(
      new Option(
        "--baseline [path]",
        "compare against a baseline; fail only on findings not in it",
      ),
    )
    .addOption(
      new Option(
        "--write-baseline [path]",
        "record current findings as the baseline, then exit 0",
      ),
    )
    .option("--no-baseline", "ignore a baseline configured by `baseline:`")
    .option("--no-check-sources", "page-side rules only; every source status is skipped")
    .option("--offline", "read nothing over the network; an end that needs it is skipped")
    .option(
      "--root <dir>",
      "directory src: paths resolve from (default: cite.root from config, else the git root, else the current directory)",
    )
    .option(
      "--repo <name=dir>",
      "a checkout an entry's source.repo may name, as name=dir relative to the current directory; repeatable; overrides cite.repos for that name",
      collect,
      [],
    )
    .option("--show-diff", "in pretty output, print the diff and commit subjects for changed")
    .option("--reveal", "in pretty output, print the decrypted path beside an encrypted source")
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni cite check docs/                          # walk a directory",
        "  manni cite check --collection guides             # one configured collection",
        '  manni cite check "docs/**/*.md" -f github        # CI annotations',
        "  manni cite check --show-diff docs/limits.md      # see what changed",
        "  manni cite check --baseline                      # fail only on new findings",
        "  manni cite check --offline                       # needs no token",
        "  cat page.md | manni cite check - --as markdown",
      ].join("\n"),
    )
    .action(async (paths: string[], options: CheckCliOptions, command: Command) => {
      try {
        const format = options.format;
        if (!isReportFormat(format)) {
          throw new CiteError(
            `Unknown --format "${format}". Use ${REPORT_FORMAT_LIST}.`,
          );
        }
        const exts = options.ext ? splitList(options.ext) : undefined;
        const stdinContent = paths.includes(STDIN_TOKEN) ? await readStdin() : undefined;
        const cwd = process.cwd();

        const run = await runCheck({
          inputs: paths,
          collection: options.collection,
          exts,
          exclude: options.exclude,
          as: options.as,
          ...configOption(options.config),
          onConfigLoaded: reportConfig(!isMachineFormat(format), cwd),
          stdinContent,
          // `undefined` rather than `false` when absent, so config still wins.
          allowEmpty: options.allowEmpty ? true : undefined,
          respectGitignore: explicitFalse(options.gitignore),
          onNotice: notice,
          baseline: options.baseline,
          writeBaseline: options.writeBaseline,
          checkSources: explicitFalse(options.checkSources),
          offline: options.offline ? true : undefined,
          // Only so the run can say git is not there to give diffs; the diffs
          // themselves are the pretty reporter's.
          showDiff: options.showDiff ? true : undefined,
          root: options.root,
          repos: parseRepoFlags(options.repo, (message) => new CiteError(message)),
        });

        let text: string;
        switch (format) {
          case "pretty":
            text = renderCheckPretty(run, {
              color: colorFor(command, process.stdout.isTTY),
              quiet: Boolean(options.quiet),
              showDiff: Boolean(options.showDiff),
              reveal: Boolean(options.reveal),
            });
            break;
          case "json":
            text = renderCheckJson(run);
            break;
          case "github":
            text = renderCheckGithub(run);
            break;
          case "sarif":
            text = renderCheckSarif(run, { onNotice: notice });
            break;
          case "junit":
            text = renderCheckJunit(run);
            break;
        }
        // Only `github` may say nothing on a clean run; every other format
        // owes its envelope even when empty.
        if (text.length > 0 || !OMITTED_WHEN_CLEAN.has(format)) {
          process.stdout.write(`${text}\n`);
        }
        // `failed` counts files with an unbaselined error-severity finding;
        // warnings never move it.
        process.exitCode = run.summary.failed > 0 ? 1 : 0;
      } catch (err) {
        fail(err);
      }
    });

  program
    .command("add")
    .description("Mint a citation for a source range and write it to a page")
    .argument(
      "<page>",
      "the page to cite from, with the claim: page:L or page:L1-L2 for body lines, or record#/pointer for a value on an audience, persona or journey record; a page in another system is confluence:<id> or its address (use - for stdin, with --as)",
    )
    .argument(
      "<src>",
      "path, path:L or path:L1-L2 relative to --root, or repo:path with the same line forms for a checkout in cite.repos, or an encrypted ~source; a page in another system is confluence:<id> or its address, with the same line forms",
    )
    .option("--id <id>", "kebab-case id, unique on the page; required with --marker")
    .option("--marker", "write a cite <id> marker above the paragraph holding the page lines and pin the text it anchors; a marker already naming the id is adopted without this flag")
    .option("--quote", "the page lines are a fenced block that reproduces the source")
    .option(
      "--encrypt",
      "write source.file encrypted, with an hmac-sha256- pin; with no key, offer to create one (an available key encrypts without the flag)",
    )
    .option("--no-encrypt", "write source.file plain, even when an encryption key is available")
    .option(
      "--encrypt-claim",
      "write the claim's hash encrypted, as an hmac-sha256- pin; with no key, offer to create one",
    )
    .option("--no-commit-sha", "do not record HEAD")
    .option("--dry-run", "print the diff; write nothing")
    .option("--as <format>", "force the page format")
    .option("--root <dir>", "directory source paths resolve from (as check)")
    .option(
      "--repo <name=dir>",
      "a checkout an entry's source.repo may name, as name=dir relative to the current directory; repeatable; overrides cite.repos for that name",
      collect,
      [],
    )
    .option("-c, --config <path>", "path to a manni config file")
    .option("--no-config", "ignore any discovered config file")
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni cite add docs/limits.md:9 lib/limits.ts:2 --id fetch-timeout",
        "  manni cite add docs/limits.md:30 lib/limits.ts:8-12 --id timeouts --marker",
        "  manni cite add docs/limits.md:14-18 lib/limits.ts:1-3 --quote",
        "  manni cite add docs/personas/theo.md#/pains/0 notes/2026-09-12.md:3-4 --id terse-messages",
        "  manni cite add handbook/spec.docx:7 lib/limits.ts:2 --id limit --encrypt-claim --no-encrypt",
        "  manni cite add docs/limits.md lib/limits.ts --dry-run",
        "  cat page.md | manni cite add -:9 lib/limits.ts:2 --as markdown > out.md",
      ].join("\n"),
    )
    .action(async (pageArgument: string, src: string, options: AddCliOptions) => {
      try {
        const { page, lines } = splitPageArgument(pageArgument);
        const usingStdin = page === STDIN_TOKEN;
        const stdinContent = usingStdin ? await readStdin() : undefined;
        const dryRun = Boolean(options.dryRun);
        const cwd = process.cwd();

        const result = await runAdd({
          page,
          pageLines: lines,
          src,
          id: options.id,
          marker: options.marker ? true : undefined,
          quote: options.quote ? true : undefined,
          // `undefined` when neither flag is given, so the key decides: an
          // available one encrypts without the flag.
          encrypt: options.encrypt,
          encryptClaim: options.encryptClaim ? true : undefined,
          commitSha: explicitFalse(options.commitSha),
          dryRun,
          as: options.as,
          ...configOption(options.config),
          // With `-` the page owns stdout; so does the diff under --dry-run.
          onConfigLoaded: reportConfig(!usingStdin && !dryRun, cwd),
          stdinContent,
          root: options.root,
          repos: parseRepoFlags(options.repo, (message) => new CiteError(message)),
          onNotice: notice,
          // Only on a terminal: off one, a missing key is a refusal, not a
          // question nobody can answer. With `-` stdin is the page, so no
          // question is put either.
          confirm: terminalConfirm(),
        });

        const message = addMessage(result);
        // A dry run prints every diff the write would make: the page's, and
        // the manifest's when the entry goes there.
        const diffs = [result.diff, result.manifest?.diff ?? ""].filter((d) => d.length > 0);
        if (usingStdin) {
          // The rewritten page owns stdout; everything else is a diagnostic.
          process.stdout.write(result.content);
          if (dryRun) for (const diff of diffs) process.stderr.write(`${diff}\n`);
          process.stderr.write(`${message}\n`);
        } else if (dryRun) {
          for (const diff of diffs) process.stdout.write(`${diff}\n`);
          process.stderr.write(`${message}\n`);
        } else {
          process.stdout.write(`${message}\n`);
        }
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  program
    .command("update")
    .description("Rewrite moved citations in place; with --accept, re-mint changed ones")
    .argument(
      "[paths...]",
      "files, directories, globs, or pages in another system, as confluence:<id> or the page's address, to update (use - for stdin)",
    )
    .option(
      "--collection <name>",
      "configured collection to run over; repeatable",
      collect,
      [],
    )
    .option("--ext <list>", "comma-separated extensions for directory walks")
    .option("--exclude <glob>", "glob to exclude; repeatable", collect, [])
    .option("--as <format>", "force an input format for every input")
    .option("-c, --config <path>", "path to a manni config file")
    .option("--no-config", "ignore any discovered config file")
    .option("--allow-empty", "treat zero matched files as success")
    .option("--no-gitignore", "update files .gitignore covers")
    .option("--no-check-sources", "refused: update needs the sources")
    .option("--offline", "read nothing over the network; an end that needs it is skipped")
    .option("--root <dir>", "directory src: paths resolve from (as check)")
    .option(
      "--repo <name=dir>",
      "a checkout an entry's source.repo may name, as name=dir relative to the current directory; repeatable; overrides cite.repos for that name",
      collect,
      [],
    )
    .option("--accept", "re-mint changed and never-true entries at HEAD; prints old and new pins")
    .option(
      "--recommit",
      "re-record commit-sha to the commit where the pinned lines arrived on HEAD's history, where the recorded commit does not contain them or is outside that history",
    )
    .option("--only <id>", "limit to entries with this id; repeatable", collect, [])
    .option("--dry-run", "print the diffs; write nothing")
    .option(
      "-f, --format <format>",
      `output: ${UPDATE_FORMATS.join(" | ")}`,
      "pretty",
    )
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni cite update docs/                          # rewrite moved entries",
        "  manni cite update --accept --only fetch-timeout docs/limits.md",
        "  manni cite update --dry-run docs/               # see the diffs first",
        "  manni cite update --recommit docs/               # repair unsupported commit-sha",
      ].join("\n"),
    )
    .action(async (paths: string[], options: UpdateCliOptions, command: Command) => {
      try {
        const format = options.format;
        if (!isUpdateFormat(format)) {
          throw new CiteError(
            `Unknown --format "${format}". Use ${COMMON_FORMAT_LIST}.`,
          );
        }
        if (!options.checkSources) {
          throw new CiteError(
            "update needs the sources: drop --no-check-sources (or `checkSources: false`).",
          );
        }
        const exts = options.ext ? splitList(options.ext) : undefined;
        const usingStdin = paths.includes(STDIN_TOKEN);
        const stdinContent = usingStdin ? await readStdin() : undefined;
        const dryRun = Boolean(options.dryRun);
        // With `-` the rewritten page owns stdout, as it does for `add -`; a
        // dry run prints the diffs instead, so the report keeps stdout.
        const pageToStdout = usingStdin && !dryRun;
        const cwd = process.cwd();

        const run = await runUpdate({
          inputs: paths,
          collection: options.collection,
          exts,
          exclude: options.exclude,
          as: options.as,
          ...configOption(options.config),
          onConfigLoaded: reportConfig(format === "pretty" && !pageToStdout, cwd),
          stdinContent,
          allowEmpty: options.allowEmpty ? true : undefined,
          respectGitignore: explicitFalse(options.gitignore),
          onNotice: notice,
          root: options.root,
          repos: parseRepoFlags(options.repo, (message) => new CiteError(message)),
          accept: options.accept ? true : undefined,
          recommit: options.recommit ? true : undefined,
          offline: options.offline ? true : undefined,
          only: options.only.length > 0 ? options.only : undefined,
          dryRun,
        });

        const text =
          format === "json"
            ? renderUpdateJson(run)
            : renderUpdatePretty(run, {
                color: colorFor(command, process.stdout.isTTY),
                // The diffs are the point of a dry run; a real run prints
                // what it rewrote and leaves the file to say the rest.
                showDiff: dryRun,
              });
        const stdinPage = pageToStdout ? run.pages.find((page) => page.content !== undefined) : undefined;
        if (stdinPage?.content !== undefined) {
          process.stdout.write(stdinPage.content);
          process.stderr.write(`${text}\n`);
        } else {
          process.stdout.write(`${text}\n`);
        }
        // Exit 1 when something was skipped with an error-severity finding:
        // work left undone, `fill`'s precedent.
        process.exitCode = run.exitCode;
      } catch (err) {
        fail(err);
      }
    });

  program
    .command("remove")
    .description("Remove the named citations from the given pages, markers and all")
    .argument(
      "[paths...]",
      "files, directories, globs, or pages in another system, as confluence:<id> or the page's address, to remove from (use - for stdin)",
    )
    .option(
      "--collection <name>",
      "configured collection to run over; repeatable",
      collect,
      [],
    )
    .option("--ext <list>", "comma-separated extensions for directory walks")
    .option("--exclude <glob>", "glob to exclude; repeatable", collect, [])
    .option("--as <format>", "force an input format for every input")
    .option("-c, --config <path>", "path to a manni config file")
    .option("--no-config", "ignore any discovered config file")
    .option("--allow-empty", "treat zero matched files as success")
    .option("--no-gitignore", "remove from files .gitignore covers")
    .option(
      "--only <id>",
      "the entry to remove, by id or by pointer (/citations/N); required, and repeatable",
      collect,
      [],
    )
    .option("--dry-run", "print the diffs and the report; write nothing")
    .option(
      "-f, --format <format>",
      `output: ${REMOVE_FORMATS.join(" | ")}`,
      "pretty",
    )
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni cite remove docs/limits.md --only fetch-timeout",
        "  manni cite remove docs/ --only fetch-timeout --only retries --dry-run",
        "  manni cite remove --collection site --only /citations/3 -f json",
      ].join("\n"),
    )
    .action(async (paths: string[], options: RemoveCliOptions, command: Command) => {
      try {
        const format = options.format;
        if (!isRemoveFormat(format)) {
          throw new CiteError(
            `Unknown --format "${format}". Use ${COMMON_FORMAT_LIST}.`,
          );
        }
        const exts = options.ext ? splitList(options.ext) : undefined;
        const usingStdin = paths.includes(STDIN_TOKEN);
        const stdinContent = usingStdin ? await readStdin() : undefined;
        const dryRun = Boolean(options.dryRun);
        // With `-` the rewritten page owns stdout, exactly as on `update -`.
        const pageToStdout = usingStdin && !dryRun;
        const cwd = process.cwd();

        const run = await runRemove({
          inputs: paths,
          collection: options.collection,
          exts,
          exclude: options.exclude,
          as: options.as,
          ...configOption(options.config),
          onConfigLoaded: reportConfig(format === "pretty" && !pageToStdout, cwd),
          stdinContent,
          allowEmpty: options.allowEmpty ? true : undefined,
          respectGitignore: explicitFalse(options.gitignore),
          onNotice: notice,
          only: options.only,
          dryRun,
        });

        const text =
          format === "json"
            ? renderRemoveJson(run)
            : renderRemovePretty(run, {
                color: colorFor(command, process.stdout.isTTY),
                // The diffs are the point of a dry run; a real run prints
                // what it removed and leaves the file to say the rest.
                showDiff: dryRun,
                dryRun,
              });
        const stdinPage = pageToStdout ? run.pages.find((page) => page.content !== undefined) : undefined;
        if (stdinPage?.content !== undefined) {
          process.stdout.write(stdinPage.content);
          process.stderr.write(`${text}\n`);
        } else {
          process.stdout.write(`${text}\n`);
        }
        // Everything named was removed, or previewed: there is no exit 1.
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  program
    .command("history")
    .description("Walk the git history and report how long each pin stood stale, and which releases shipped it")
    .argument("[paths...]", "files, directories, or globs whose citations are walked")
    .option(
      "--collection <name>",
      "configured collection to walk; repeatable",
      collect,
      [],
    )
    .option("--ext <list>", "comma-separated extensions for directory walks")
    .option("--exclude <glob>", "glob to exclude; repeatable", collect, [])
    .option("--as <format>", "force the page format for every input")
    .option("-c, --config <path>", "path to a manni config file")
    .option("--no-config", "ignore any discovered config file")
    .option("--allow-empty", "treat zero matched files as success")
    .option("--no-gitignore", "walk pages .gitignore covers")
    .option("--root <dir>", "directory src: paths resolve from (as check)")
    .option(
      "--newer-than <duration>",
      "walk only the commits within this span of HEAD's committer time, e.g. 90d or 12w",
    )
    .option(
      "-f, --format <format>",
      `output: ${HISTORY_FORMATS.join(" | ")}`,
      "pretty",
    )
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni cite history docs/limits.md                 # one page's stale windows",
        "  manni cite history                                # every collection",
        "  manni cite history -f json | jq .summary.staleSeconds",
        "  manni cite history --newer-than 90d               # the last quarter only",
      ].join("\n"),
    )
    .action(async (paths: string[], options: HistoryCliOptions, command: Command) => {
      try {
        const format = options.format;
        if (!isHistoryFormat(format)) {
          throw new CiteError(
            `Unknown --format "${format}". Use ${COMMON_FORMAT_LIST}.`,
          );
        }
        const cwd = process.cwd();
        const run = await runHistory({
          inputs: paths,
          collection: options.collection,
          exts: options.ext ? splitList(options.ext) : undefined,
          exclude: options.exclude,
          as: options.as,
          ...configOption(options.config),
          onConfigLoaded: reportConfig(format === "pretty", cwd),
          allowEmpty: options.allowEmpty ? true : undefined,
          respectGitignore: explicitFalse(options.gitignore),
          onNotice: notice,
          root: options.root,
          newerThan: options.newerThan,
        });
        const text =
          format === "json"
            ? renderHistoryJson(run)
            : renderHistoryPretty(run, { color: colorFor(command, process.stdout.isTTY) });
        process.stdout.write(`${text}\n`);
        // A report, not a gate: whatever the walk found, it exits 0.
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  program
    .command("show")
    .description("Print a page as cite reads it, with the line numbers add takes")
    .argument(
      "<page>",
      "the file to print, or a page in another system, as confluence:<id> or the page's address, with the lines to print: page:L or page:L1-L2; a source works too (use - for stdin, with --as)",
    )
    .option("--as <format>", "force the format")
    .option(
      "-f, --format <format>",
      `output: ${SHOW_FORMATS.join(" | ")}`,
      "pretty",
    )
    .option("-c, --config <path>", "path to a manni config file")
    .option("--no-config", "ignore any discovered config file")
    .addHelpText(
      "after",
      [
        "",
        "Examples:",
        "  manni cite show handbook/spec.docx                # every line, numbered",
        "  manni cite show handbook/spec.docx:7-9            # three of them",
        "  manni cite show confluence:12345                  # a Confluence page",
        "  manni cite show handbook/spec.docx -f json | jq -r '.lines[]'",
      ].join("\n"),
    )
    .action(async (argument: string, options: ShowCliOptions) => {
      try {
        const { format } = options;
        if (format !== "pretty" && format !== "json") {
          throw new CiteError(`Unknown --format "${format}". Use ${COMMON_FORMAT_LIST}.`);
        }
        const { page, lines } = splitPageArgument(argument);
        const result = await runShow({
          page,
          lines,
          as: options.as,
          ...configOption(options.config),
          stdinContent: page === STDIN_TOKEN ? await readStdin() : undefined,
        });
        process.stdout.write(`${format === "json" ? renderShowJson(result) : renderShowPretty(result)}\n`);
        process.exitCode = 0;
      } catch (err) {
        fail(err);
      }
    });

  return program;
}
