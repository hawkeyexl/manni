/**
 * The `cite:` section of manni.config.yaml, and the run resolution every
 * command shares (meta's rule: positional inputs resolve from cwd, a
 * collection's `paths` from the config directory; `root` and `baseline` are
 * config-dir relative). The document set itself is not a `cite:` key:
 * proposal 0041 put it in the family-level `collections:` list, which the
 * shared loader parses and `resolveCiteRun` selects from. Unknown keys, rules
 * or levels are errors that name the supported keys and never echo a value.
 * Root resolution: `--root` (cwd-relative) > `cite.root` > git root > cwd,
 * with a notice on the last fallback. Repos (proposal 0100): `--repo`
 * (cwd-relative) > `cite.repos` (config-dir relative), per name. The encryption key is the family's, not
 * a `cite:` key: `MANNI_ENCRYPTION_KEY` > the top-level `encryptionKey:` >
 * none, resolved in src/shared/encryption-key.ts (proposal 0045).
 */
import { resolve } from "node:path";
import { selectCollections } from "../../shared/collections.js";
import {
  findConfigFile,
  readConfigFile,
  type ConfigFile,
  type ConfigFileOptions,
} from "../../shared/config-file.js";
import { resolveEncryptionKey } from "../../shared/encryption-key.js";
import { findGitRoot } from "../../shared/git-root.js";
import { SEVERITIES } from "../../shared/severity.js";
import { CiteError } from "../errors.js";
import {
  CITE_RULES,
  type CiteConfig,
  type CiteRule,
  type CiteRun,
  type CiteSeverity,
  type LoadedCiteConfig,
} from "../types.js";
import { REPO_PATTERN } from "./range.js";
import { isCiteRule } from "./severity.js";
import { Systems } from "./systems.js";

export const CITE_SECTION = "cite";

export const DEFAULT_CITE_BASELINE_PATH = ".manni-cite-baseline.json";

/** The keys `cite:` accepts, in the order the reference table lists them. */
const CONFIG_KEYS: readonly (keyof CiteConfig)[] = [
  "allowEmpty",
  "respectGitignore",
  "root",
  "repos",
  "baseline",
  "checkSources",
  "severity",
];

/**
 * The key the family encryption key replaced (proposal 0045). It keyed cite's
 * own hashed tokens; values are now encrypted under one key every tool reads,
 * so the old key is refused by name rather than called a typo. The message
 * never quotes the value, which was a secret.
 */
const SALT_KEY = "salt";
const saltRefusal = (source: string): string =>
  `${source}: "salt" is no longer a cite key. Values are encrypted with a family key: a top-level encryptionKey:, or MANNI_ENCRYPTION_KEY. Run \`manni key set\`.`;

/**
 * The levels a rule takes: the family scale, most severe first, then `off`.
 * Built from `SEVERITIES`, so a level the family adds is a level cite takes.
 */
const SEVERITY_LEVELS: readonly CiteSeverity[] = [...[...SEVERITIES].reverse(), "off"];

function isLevel(value: unknown): value is CiteSeverity {
  return typeof value === "string" && (SEVERITY_LEVELS as readonly string[]).includes(value);
}

/**
 * Where the metadata tool's configuration reference documents `collections:`.
 * The literal meta's `config.ts` carries, repeated because that module is
 * meta's own and sibling tools import only its public and family barrels.
 */
const CONFIG_REF = "https://hawkeyexl.github.io/manni/meta/reference/configuration/";

/**
 * The two keys proposal 0041 moved out of `cite:` and up to the family level.
 * Refused rather than aliased, as meta refuses them: an alias would be a
 * second place to declare a document set that is meant to be declared once.
 */
const MOVED_KEYS: readonly string[] = ["paths", "exclude"];

/**
 * Refuse a moved key before the unknown-key check, which would otherwise call
 * `paths` a typo. Same sentence as meta's, with the section renamed.
 */
function assertNoMovedKeys(raw: Record<string, unknown>, source: string): void {
  for (const key of MOVED_KEYS) {
    if (Object.hasOwn(raw, key)) {
      throw new CiteError(
        `${source}: "${key}" is no longer a cite key. Document sets are declared once for every tool, under a top-level collections: list. See ${CONFIG_REF}#collections`,
      );
    }
  }
}

const CONFIG_FILE: ConfigFileOptions = {
  section: CITE_SECTION,
  // The citation tool never had a file of its own before the family file.
  legacyNames: [],
  toError: (message) => new CiteError(message),
};

/**
 * A key the parser does not know is a typo, not a no-op. Dropping it in
 * silence would let `allowEmtpy: true` read as configured and be nothing.
 * `where` is the mapping as the user spells it: `cite` or `cite.severity`.
 */
function rejectUnknownKeys(
  obj: Record<string, unknown>,
  allowed: readonly string[],
  where: string,
  source: string,
): void {
  for (const key of Object.keys(obj)) {
    if (!allowed.includes(key)) {
      throw new CiteError(
        `Unknown key "${key}" under ${where}: in ${source}. Supported keys: ${allowed.join(", ")}.`,
      );
    }
  }
}

/**
 * Every type error names the key and the type it wanted, and nothing else.
 * A value can be a secret pasted under the wrong key, and a message that
 * quoted it would put it in a CI log; the same shape for every key keeps that
 * a rule rather than a special case.
 */
function wrongType(key: string, expected: string, source: string): CiteError {
  return new CiteError(`cite.${key} in ${source} must be ${expected}.`);
}

function asBoolean(value: unknown, key: string, source: string): boolean {
  if (typeof value !== "boolean") throw wrongType(key, "a boolean", source);
  return value;
}

function asString(value: unknown, key: string, source: string): string {
  if (typeof value !== "string") throw wrongType(key, "a string", source);
  return value;
}

function isMapping(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** How a bad repo name is described, after what the name is. */
const REPO_NAME_RULE = "must be lowercase letters, digits and hyphens, starting with a letter or digit";

/**
 * `cite.repos`: a name each entry's `source.repo` may give, mapped to that
 * checkout's directory as written (proposal 0100). A value is never echoed.
 */
function parseRepos(value: unknown, source: string): Record<string, string> {
  if (!isMapping(value)) throw wrongType("repos", "a mapping", source);
  const repos: Record<string, string> = {};
  for (const [name, dir] of Object.entries(value)) {
    if (!REPO_PATTERN.test(name)) {
      throw new CiteError(`cite.repos key "${name}" in ${source} ${REPO_NAME_RULE}.`);
    }
    repos[name] = asString(dir, `repos.${name}`, source);
  }
  return repos;
}

/**
 * Split the repeatable `--repo <name=dir>` into name -> dir, the directory as
 * typed. The first `=` splits, so a directory may hold one; nothing splits on
 * a comma. `toError` is the calling tool's error class, so a bad value exits 2
 * from whichever domain took the flag.
 */
export function parseRepoFlags(
  values: readonly string[],
  toError: (message: string) => Error,
): Record<string, string> {
  const repos: Record<string, string> = {};
  for (const value of values) {
    const eq = value.indexOf("=");
    const name = eq === -1 ? "" : value.slice(0, eq);
    const dir = eq === -1 ? "" : value.slice(eq + 1);
    if (name === "" || dir === "") {
      const hint = REPO_PATTERN.test(value) ? `${value}=../${value}` : `<name>=${value}`;
      throw toError(`--repo "${value}" is not name=dir. Use --repo ${hint}.`);
    }
    if (!REPO_PATTERN.test(name)) throw toError(`--repo name "${name}" ${REPO_NAME_RULE}.`);
    if (Object.hasOwn(repos, name)) throw toError(`--repo names ${name} twice.`);
    repos[name] = dir;
  }
  return repos;
}

function parseSeverity(
  value: unknown,
  source: string,
): Partial<Record<CiteRule, CiteSeverity>> {
  if (!isMapping(value)) throw wrongType("severity", "a mapping", source);
  rejectUnknownKeys(value, CITE_RULES, "cite.severity", source);
  const severity: Partial<Record<CiteRule, CiteSeverity>> = {};
  for (const [rule, level] of Object.entries(value)) {
    // `rejectUnknownKeys` already settled this; the guard is for the type.
    if (!isCiteRule(rule)) continue;
    if (!isLevel(level)) {
      // A level is not a secret, so a string one is quoted back: `eror` reads
      // as the typo it is. Anything else is described by type only.
      const got = typeof level === "string" ? `, not "${level}"` : "";
      throw new CiteError(
        `cite.severity.${rule} in ${source} must be one of ${SEVERITY_LEVELS.join(", ")}${got}.`,
      );
    }
    severity[rule] = level;
  }
  return severity;
}

/**
 * Validate the `cite:` slice of a family file. `raw` is what the loader cut
 * out: `null` for an empty section, which is the same as no keys at all.
 * `source` is the file as the user would name it, for the messages.
 */
export function parseCiteConfig(raw: unknown, source: string): CiteConfig {
  if (raw == null) return {};
  if (!isMapping(raw)) {
    throw new CiteError(`cite: in ${source} must be a mapping.`);
  }
  assertNoMovedKeys(raw, source);
  // Before the unknown-key check, which would call it a typo.
  if (Object.hasOwn(raw, SALT_KEY)) throw new CiteError(saltRefusal(source));
  rejectUnknownKeys(raw, CONFIG_KEYS, "cite", source);
  const config: CiteConfig = {};
  if (raw.allowEmpty !== undefined)
    config.allowEmpty = asBoolean(raw.allowEmpty, "allowEmpty", source);
  if (raw.respectGitignore !== undefined)
    config.respectGitignore = asBoolean(raw.respectGitignore, "respectGitignore", source);
  if (raw.root !== undefined) config.root = asString(raw.root, "root", source);
  if (raw.repos !== undefined) config.repos = parseRepos(raw.repos, source);
  if (raw.baseline !== undefined)
    config.baseline = asString(raw.baseline, "baseline", source);
  if (raw.checkSources !== undefined)
    config.checkSources = asBoolean(raw.checkSources, "checkSources", source);

  if (raw.severity !== undefined) config.severity = parseSeverity(raw.severity, source);
  return config;
}

/**
 * The family file itself, found as `loadCiteConfig` finds it but before its
 * `cite:` slice is parsed: the text, the section shape and the family keys
 * (`collections:`, `encryptionKey:`), for a caller that needs more than the
 * values, such as a write that puts a key there. `null` when discovery finds
 * nothing.
 */
export function readCiteConfigFile(
  explicitPath: string | undefined,
  cwd: string,
): Promise<ConfigFile | null> {
  return explicitPath
    ? readConfigFile(explicitPath, cwd, CONFIG_FILE)
    : findConfigFile(cwd, CONFIG_FILE);
}

/**
 * Load the config from an explicit path (an error if missing) or by
 * discovery: cwd and each ancestor up to the nearest `.git` boundary, reading
 * `manni.config.yaml` at its `cite:` key. A family file with neither `cite:`
 * nor `collections:` belongs to a sibling tool and discovery keeps looking;
 * one with `collections:` alone is this tool's config with no options of its
 * own (0041). See src/shared/config-file.ts for the rules. `null` when
 * discovery finds nothing.
 */
export async function loadCiteConfig(
  explicitPath?: string,
  cwd: string = process.cwd(),
): Promise<LoadedCiteConfig | null> {
  const file = await readCiteConfigFile(explicitPath, cwd);
  return file === null ? null : toLoaded(file);
}

/** A discovered file's `cite:` slice, parsed, with where it came from. */
function toLoaded(file: ConfigFile): LoadedCiteConfig {
  return {
    config: parseCiteConfig(file.value, file.source),
    path: file.path,
    dir: file.dir,
    source: file.source,
    collections: file.collections,
  };
}

export interface CiteRunOptions {
  cwd: string;
  /** `-c/--config`. */
  configPath?: string;
  /** `--no-config`: skip discovery and run on the built-in defaults. */
  noConfig?: boolean;
  /**
   * Positional inputs; empty means fall back to the selected collections'
   * `paths:`. The stdin token `-` cancels that implicit fallback like any
   * other input, but never an explicit `--collection`: stdin is no path, so
   * it rides beside the flag and the named collection is still resolved.
   */
  inputs: string[];
  /**
   * `--collection <name>`, repeatable: the collections this run covers. Empty
   * or absent means every declared one, the same thing, because commander's
   * collector hands `[]` over when the flag was never typed.
   */
  collection?: string[];
  /** `--root`, cwd-relative. */
  root?: string;
  /**
   * `--repo`, already split (see `parseRepoFlags`): name -> directory,
   * cwd-relative. Each overrides `cite.repos` for its name, and survives
   * `--no-config`.
   */
  repos?: Record<string, string>;
  onConfigLoaded?: (info: { path: string; dir: string }) => void;
  /** Told once when the root fell back to cwd. */
  onNotice?: (message: string) => void;
  /**
   * Whether the run resolves `src:` paths at all. Default true. `false`
   * silences the notice about where they would resolve from, which `remove`
   * has no use for: it edits a page and never reads a source.
   */
  resolvesSources?: boolean;
  /** Defaults to `process.env`; a test hands in its own. */
  env?: NodeJS.ProcessEnv;
  /** `false` for a run that decrypts nothing: no key is asked for, so a malformed one is no matter. */
  readsKey?: boolean;
  /** `--offline`: no system is asked for a page. Absent on a command with no such flag. */
  offline?: boolean;
}

/** The stdin token, repeated so this module does not depend on the file loader above it. */
const STDIN = "-";

/**
 * Settle what every command core needs before it touches a file: which
 * config governs the run, what to resolve and from where, the root `src:`
 * paths resolve against, and the encryption key.
 */
export async function resolveCiteRun(opts: CiteRunOptions): Promise<CiteRun> {
  const cwd = resolve(opts.cwd);
  const env = opts.env ?? process.env;

  // `--collection` names something only a config can define, and selects a
  // set the operator did not type, so it composes with neither positional
  // paths nor `--no-config`. The same two sentences meta and a11y use.
  // Stdin is one more input rather than a path, so it rides beside the flag.
  const wanted = opts.collection ?? [];
  // The paths the operator actually typed. Stdin is not one of them, which is
  // what lets a `-` ride beside the flag instead of being refused as a path.
  const typedInputs = opts.inputs.filter((input) => input !== STDIN);
  if (wanted.length > 0 && typedInputs.length > 0) {
    throw new CiteError(
      "--collection selects a configured collection; it cannot be combined with paths.",
    );
  }

  // `--no-config` wins over an explicit path, as in meta: the CLI cannot
  // supply both, but the cores are public API. It drops the collections with
  // the section: the file the run was told to ignore is where both live.
  const file = opts.noConfig ? null : await readCiteConfigFile(opts.configPath, cwd);
  const loaded = file === null ? null : toLoaded(file);
  if (wanted.length > 0 && loaded === null) {
    throw new CiteError("--collection needs a config file to select from.");
  }
  if (loaded) opts.onConfigLoaded?.({ path: loaded.path, dir: loaded.dir });
  const config = loaded ? loaded.config : null;

  // Selected whatever the inputs are: a typed file is still a member of the
  // collections that contain it. An unknown name is the shared helper's error.
  const collections = loaded
    ? selectCollections(loaded.collections, wanted, loaded.source, (message) => new CiteError(message))
    : [];

  // One base per run: positional paths are typed from a shell and stay
  // cwd-relative; a collection's `paths:` was written next to the config and
  // resolves there.
  // `--collection` is a request the run has to honour, as in meta: the named
  // collection's pages are resolved even when stdin rides beside the flag.
  // Counting `-` as a path made `cite check - --as markdown --collection
  // pages` check stdin, open no page of the collection, print no finding and
  // exit 0. The implicit fallback is not a request, and a lone `-` cancels it
  // as before: a piped page is a run of its own.
  const fromCollections = wanted.length > 0 || opts.inputs.length === 0;
  const collectionPaths = fromCollections ? collections.flatMap((c) => c.paths) : [];
  const systems = new Systems(file?.tools ?? {}, {
    env,
    offline: opts.offline === true,
    cwd: loaded?.dir ?? cwd,
    ...(opts.offline === undefined ? {} : { unset: "Set it, or pass --offline to skip what needs it." }),
  });
  const collectionSystems = fromCollections ? collections.flatMap((c) => c.remote?.paths ?? []) : [];
  const typed = opts.inputs.map((input) => systems.named(input));
  const typedSystems = typed.filter((input) => systems.covers(input, cwd));
  const typedFiles = typed.filter((input) => !typedSystems.includes(input));
  // Stdin keeps its typed position; the globs follow it in declaration order.
  const inputs = [...typedFiles, ...collectionPaths];
  // Only a path needs a base, so it follows the globs when they contributed
  // and stays at the working directory otherwise — stdin included.
  const base = collectionPaths.length + collectionSystems.length > 0 && loaded ? loaded.dir : cwd;

  let root: string;
  if (opts.root !== undefined) {
    root = resolve(cwd, opts.root);
  } else if (loaded && config?.root !== undefined) {
    root = resolve(loaded.dir, config.root);
  } else {
    const gitRoot = findGitRoot(cwd);
    if (gitRoot !== null) {
      root = gitRoot;
    } else {
      root = cwd;
      // Said only to a run that will resolve a source against it.
      if (opts.resolvesSources !== false) {
        opts.onNotice?.(`No git root found; resolving src: paths from ${cwd}`);
      }
    }
  }

  // Config repos sit next to the config; a typed `--repo` is cwd-relative and
  // wins per name. Nothing is opened here: a checkout opens when an entry
  // names it.
  const repos: Record<string, string> = {};
  if (loaded && config?.repos !== undefined) {
    for (const [name, dir] of Object.entries(config.repos)) {
      if (systems.has(name)) {
        throw new CiteError(`${loaded.source}: cite.repos.${name} is also a system under tools. Rename the repo.`);
      }
      repos[name] = resolve(loaded.dir, dir);
    }
  }
  for (const [name, dir] of Object.entries(opts.repos ?? {})) {
    if (systems.has(name)) throw new CiteError(`--repo ${name} is also a system under tools. Rename the repo.`);
    repos[name] = resolve(cwd, dir);
  }

  // The family key, from the environment or the file's top level. A
  // malformed one is refused here, before any page is read.
  const { key, source: keySource } =
    opts.readsKey === false
      ? { key: undefined, source: "none" as const }
      : resolveEncryptionKey({ env, file, toError: (message) => new CiteError(message) });

  return {
    config,
    inputs,
    base,
    collections,
    fromCollections,
    ...(loaded ? { configDir: loaded.dir, configPath: loaded.path, configSource: loaded.source } : {}),
    root,
    repos,
    systems,
    systemInputs: [...typedSystems, ...collectionSystems],
    key,
    keySource,
    ...(file === null ? {} : { configFile: file }),
  };
}
