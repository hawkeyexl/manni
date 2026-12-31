/**
 * `manni key rotate [paths...]`: re-encrypt every encrypted value under a new
 * key, then write the key (proposal 0045).
 *
 * Values are found by their ciphertext, never through schema marks: meta's
 * `reencryptMetadata` takes every string of the ciphertext shape in a page's
 * metadata, and cite's `reencryptCitations` every encrypted `source.file` with its
 * keyed pin. A value already under the new key counts as done, so a run can
 * always be repeated.
 *
 * A value does not have to sit in a page. An external-metadata manifest
 * (proposal 0037) holds the private half of the same documents, which is
 * where an encrypted value most often lives, so the local manifests of the
 * collections a run covers are re-encrypted with the pages. See
 * `planManifests`.
 *
 * Input resolution is `cite check`'s: positional paths from `cwd`, else the
 * selected collections' `paths:` from the config's directory, `--exclude`
 * added to a collection's own `exclude:`, and zero files an error unless
 * `--allow-empty`.
 *
 * Every page and manifest is re-encrypted in memory first. One skip and
 * nothing is written (exit 1). Otherwise a whole run whose key comes from the
 * config writes in three steps, so that an interruption at any point leaves
 * every value readable by the next run:
 *
 * 1. the config: `encryptionKey:` the new key, `encryptionKeyPrevious:` the
 *    old one, in one atomic write;
 * 2. the pages, then the manifests;
 * 3. the config again, without `encryptionKeyPrevious:`.
 *
 * A run that finds `encryptionKeyPrevious:` finishes that rotation: from the
 * previous key to the current one. A narrowed run (paths or `--collection`)
 * and a run whose key comes from `MANNI_ENCRYPTION_KEY` write pages and
 * manifests and never the config. `--dry-run` writes nothing at all.
 */
import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { isAbsolute, join, relative, resolve, sep } from "node:path";
import { parse as parseYaml } from "yaml";
import {
  DEFAULT_CITE_BASELINE_PATH,
  GIT_UNAVAILABLE_HISTORY,
  ManifestSet,
  buildSourceIndex,
  checkoutResolver,
  gitClient,
  loadCitationSidecars,
  noGit,
  parseCiteConfig,
  readPage,
  reencryptCitationEntries,
  reencryptCitations,
  type CiteConfig,
  type CheckoutResolver,
  type CitationSidecars,
  type GitClient,
  type ReencryptCitationsResult,
  type SourceIndex,
} from "../../cite/index.js";
import { holdsEncrypted } from "../../cite/core/reencrypt.js";
import { requireText } from "../../cite/readers/index.js";
import { Systems, requireSystemPage } from "../../cite/core/systems.js";
import {
  PATH_JOIN,
  classifyRef,
  externalMetadataJoin,
  loadExternalMetadata,
  reencryptMetadata,
  supportedExtensions,
  writeFileAtomic,
  type ExternalMetadataEntry,
  type ExternalMetadataIndex,
  type ExternalMetadataValue,
} from "../../meta/index.js";
import {
  STDIN_TOKEN,
  assertNonEmpty,
  configMarks,
  extractorByName,
  gitignoreOptions,
  reencryptData,
  resolveTargetSet,
  spliceManifestValue,
} from "../../meta/internal.js";
import { isKeyedPin } from "../../shared/pin.js";
import { isMember, selectCollections, type CollectionConfig } from "../../shared/collections.js";
import { CITE_ONLY_EXTENSIONS, isCiteOnly } from "../../shared/cite-only.js";
import { isWholeSystem, systemPage, systemPatternCovers } from "../../shared/systems.js";
import type { ConfigFile } from "../../shared/config-file.js";
import { resolveEncryptionKey, writeEncryptionKey } from "../../shared/encryption-key.js";
import { generateEncryptionKey, isValidEncryptionKey } from "../../shared/encryption.js";
import { findGitRoot } from "../../shared/git-root.js";
import {
  findPageManifests,
  hasPagePlaceholder,
  pageManifestPath,
} from "../../shared/page-manifest.js";
import { readRotateConfig, toKeyError, unfinishedRotation } from "../core/config.js";
import { KeyError } from "../errors.js";
import type {
  KeyRotateOptions,
  KeyRotateResult,
  RotateManifest,
  RotateOutcome,
  RotatePage,
  RotatedValue,
  SkippedValue,
} from "../types.js";

const BAD_TO = "--to must be at least 32 hex or base64url characters.";
const NO_STDIN =
  "key rotate reads and writes files, so it takes no stdin (`-`). Name the files instead.";
const WITH_PATHS =
  "--collection selects a configured collection; it cannot be combined with paths.";
const NEEDS_CONFIG = "--collection needs a config file to select from.";
const NO_KEY =
  "No encryption key is available, so nothing can be re-encrypted. Run `manni key set` first.";
const ENV_NEEDS_TO =
  "The key comes from MANNI_ENCRYPTION_KEY; pass --to <value>, re-encrypt with it, then update the secret. Nothing is written to config.";
const NARROWED_NEEDS_TO = "A run over part of the family needs --to, and never writes the key.";
const NO_FILES =
  "No files to re-encrypt. Pass paths/globs, or declare a collection under `collections:` in manni.config.yaml.";

/**
 * Any ciphertext at all. A page without one has nothing to rotate, so it costs
 * no parse; with one, the page is parsed and the tag decides.
 */
const ANY_CIPHERTEXT = /~[A-Za-z0-9_-]{82,}|hmac-sha256-[0-9a-f]{64}/;

/** The `cite:` section of the file, for `root:`, `repos:` and `baseline:`; `{}` without one. */
function citeSection(file: ConfigFile | null): CiteConfig {
  if (file === null) return {};
  const doc: unknown = parseYaml(file.text);
  if (typeof doc !== "object" || doc === null || !("cite" in doc)) return {};
  return parseCiteConfig(doc.cite, file.source);
}

/**
 * Where cited sources resolve from, as `cite` resolves it: `--root` (cwd
 * relative) > `cite.root` (config relative) > the git root > `cwd`.
 */
function rootFor(
  flag: string | undefined,
  cite: CiteConfig,
  file: ConfigFile | null,
  cwd: string,
): { root: string; fellBack: boolean } {
  if (flag !== undefined) return { root: resolve(cwd, flag), fellBack: false };
  if (file !== null && cite.root !== undefined) {
    return { root: resolve(file.dir, cite.root), fellBack: false };
  }
  const gitRoot = findGitRoot(cwd);
  return gitRoot === null ? { root: cwd, fellBack: true } : { root: gitRoot, fellBack: false };
}

/**
 * The checkouts an entry's `source.repo` may name, as `cite` resolves them:
 * `cite.repos` from the config's directory, then `--repo` from `cwd`, the
 * flag winning per name.
 */
function reposFor(
  flags: Readonly<Record<string, string>> | undefined,
  cite: CiteConfig,
  file: ConfigFile | null,
  cwd: string,
): Record<string, string> {
  const repos: Record<string, string> = {};
  // `cite` is `{}` without a file, so a config repo always has a directory to sit beside.
  if (file !== null) for (const [name, dir] of Object.entries(cite.repos ?? {})) repos[name] = resolve(file.dir, dir);
  for (const [name, dir] of Object.entries(flags ?? {})) repos[name] = resolve(cwd, dir);
  return repos;
}

function isEnoent(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "ENOENT";
}

async function indexFor(root: string, client: GitClient): Promise<SourceIndex> {
  try {
    return await buildSourceIndex(root, { gitClient: client });
  } catch (error) {
    if (isEnoent(error)) throw new KeyError(`Root directory not found: ${root}. Fix --root, or cite.root in manni.config.yaml.`);
    throw error;
  }
}

/**
 * The page's encrypted citations, the only ones a rotation reads sources
 * for: whether it has any, and whether one carries a commit (its own or the
 * page's), which is when history would be read.
 */
function encryptedCitations(
  file: string,
  content: string,
  format: string | undefined,
): { any: boolean; withCommit: boolean } {
  const read = readPage(file, content, format === undefined ? undefined : { format });
  const encrypted = read.citations.filter(({ citation }) => holdsEncrypted(citation));
  return {
    any: encrypted.length > 0,
    withCommit: encrypted.some(
      ({ citation }) =>
        citation.source["commit-sha"] !== undefined || isKeyedPin(citation.claim?.integrity ?? ""),
    ),
  };
}

interface Planned {
  page: RotatePage;
  path: string;
  content: string;
  changed: boolean;
}

/**
 * The citations of one page that a manifest owns (proposal 0044). They are
 * re-encrypted exactly as a page's own are — a citation counts as done only
 * when its `source.file` decrypts under the new key *and* its pin holds —
 * and written back as one value per page, each manifest written once.
 *
 * Kept in its own function, and reached from one place in the loop below, so
 * nothing about how *meta* values are rotated changes.
 */
async function rotateManifestCitations(
  sidecars: CitationSidecars | null,
  manifests: ManifestSet,
  page: { file: string; content: string; format?: string },
  opts: {
    root: string;
    fromKey: string;
    toKey: string;
    gitClient: GitClient;
    pageGitClient: GitClient;
    /** The text of a page that was not opened yet: a Word file, whose claims alone need it. */
    readText?: () => Promise<string>;
    sourceIndex: () => Promise<SourceIndex>;
    checkouts: () => Promise<CheckoutResolver>;
  },
): Promise<{ rewritten: RotatedValue[]; skipped: SkippedValue[]; wantsHistory: boolean }> {
  const none = { rewritten: [], skipped: [], wantsHistory: false };
  if (sidecars === null) return none;
  const sidecar = await sidecars.forPage(page.file, page.content, page.format);
  const owner = sidecar.owner;
  if (owner === undefined || sidecar.citations === undefined) return none;
  // Only a manifest entry that actually holds a ciphertext costs an index.
  if (!sidecar.citations.some((input) => ANY_CIPHERTEXT.test(JSON.stringify(input.entry)))) {
    return none;
  }
  const claims = sidecar.citations.some((input) => holdsKeyedClaim(input.entry));
  const content = claims && opts.readText !== undefined ? await opts.readText() : page.content;
  const result = await reencryptCitationEntries(
    { ...page, content, citations: sidecar.citations },
    {
      root: opts.root,
      fromKey: opts.fromKey,
      toKey: opts.toKey,
      gitClient: opts.gitClient,
      pageGitClient: opts.pageGitClient,
      sourceIndex: await opts.sourceIndex(),
      checkouts: await opts.checkouts(),
    },
  );
  if (result.changed && sidecar.entry !== undefined) {
    await manifests.write(owner, sidecar.entry, result.entries, 0);
  }
  return {
    rewritten: result.rewritten.map((r) => ({ kind: "citation" as const, ...r })),
    skipped: result.skipped.map((s) => ({ kind: "citation" as const, ...s })),
    // A pin that no longer holds is re-keyed from the lines at its commit.
    wantsHistory:
      claims || sidecar.citations.some((input) => /"commit-sha"\s*:/.test(JSON.stringify(input.entry))),
  };
}

/** Whether a manifest entry's claim has an encrypted hash, read before the entry is validated. */
function holdsKeyedClaim(entry: unknown): boolean {
  if (typeof entry !== "object" || entry === null || !("claim" in entry)) return false;
  const { claim } = entry;
  return (
    typeof claim === "object" &&
    claim !== null &&
    "integrity" in claim &&
    typeof claim.integrity === "string" &&
    isKeyedPin(claim.integrity)
  );
}

interface PlannedManifest {
  manifest: RotateManifest;
  path: string;
  /** The manifest's text, with every rewritten value spliced into it. */
  text: string;
  changed: boolean;
}

/** How a run spells a manifest: relative to its base, like every file label. */
function reportedPath(abs: string, base: string): string {
  const rel = relative(base, abs);
  return rel === "" ? "." : rel.split(sep).join("/");
}

/**
 * The collections whose manifests this run covers. A run over every
 * collection, and one narrowed by `--collection`, covers the collections it
 * selected. A run over positional paths covers the collections those files
 * belong to, so the private half of a page a run re-encrypts moves with it.
 */
function manifestCollections(
  collections: readonly CollectionConfig[],
  opts: {
    fromCollections: boolean;
    files: readonly string[];
    base: string;
    configDir: string;
  },
): CollectionConfig[] {
  if (opts.fromCollections) return [...collections];
  const rels = opts.files.map((rel) =>
    reportedPath(resolve(opts.base, rel), opts.configDir),
  );
  return collections.filter((c) => rels.some((rel) => isMember(c, rel)));
}

/** The owned values one manifest entry supplies, or an empty map. */
function valuesOf(
  index: ExternalMetadataIndex,
  entry: ExternalMetadataEntry,
): ReadonlyMap<string, ExternalMetadataValue> {
  const empty = new Map<string, ExternalMetadataValue>();
  if (entry.join === PATH_JOIN) {
    return entry.abs === undefined ? empty : (index.byPath.get(entry.abs) ?? empty);
  }
  return index.byField.get(entry.join)?.get(entry.spelled) ?? empty;
}

/**
 * Re-encrypt the metadata values that live in the selected collections' local
 * manifests (proposals 0037, 0039 and 0041).
 *
 * A manifest is private by construction, so it is where an encrypted value is
 * most likely to sit. Rotation would otherwise leave it under the old key and
 * `meta validate` would report `encrypted:unreadable` on every page the
 * manifest feeds.
 *
 * Two things are left alone. A URL manifest is somebody else's file and
 * read-only (0038), so it is never loaded, and a rotation reaches no network.
 * The `citations` key is cite's: it re-keys a citation's source together with
 * its pin, under its own context, and re-encrypting the source alone would
 * break the pin. `reencryptData` skips it for the same reason
 * `reencryptMetadata` does on a page.
 *
 * Text in, text out. Each value is spliced into the manifest by
 * `spliceManifestValue`, which replaces that value's range and keeps every
 * other byte: the comments, the key order, the quoting and the line endings.
 * Nothing is written here; the caller writes when every value could be
 * re-encrypted.
 */
async function planManifests(opts: {
  collections: readonly CollectionConfig[];
  configDir: string;
  base: string;
  fromKey: string;
  toKey: string;
  /** The run's pages, as absolute paths, which a `{page}` manifest (0058) is read for. */
  pages: readonly string[];
  /** A run over the whole family: no paths and no `--collection`. */
  whole: boolean;
}): Promise<PlannedManifest[]> {
  const local = opts.collections
    .map((c) => ({
      ...c,
      externalMetadata: c.externalMetadata.filter(
        (m) => classifyRef(m.file).kind !== "url",
      ),
    }))
    .filter((c) => c.externalMetadata.length > 0);
  if (local.length === 0) return [];

  // A `{page}` entry (proposal 0058) is one manifest per page, so its files
  // are enumerated rather than named: each page of the run resolves its own,
  // and a whole run adds every file the pattern's glob finds, so a manifest
  // whose page is gone is re-encrypted too (0058 stress test 12). The pages
  // those files name are handed to the loader like the run's own.
  const pages = new Set(opts.pages);
  if (opts.whole) {
    for (const c of local) {
      for (const m of c.externalMetadata) {
        if (!hasPagePlaceholder(m.file)) continue;
        for (const found of findPageManifests(m.file, opts.configDir, (rel) => isMember(c, rel))) {
          for (const entry of found.entries) pages.add(entry.pageAbs);
        }
      }
    }
  }

  const index = await loadExternalMetadata(local, {
    configDir: opts.configDir,
    base: opts.base,
    pages: [...pages],
  });
  if (index === null) return [];

  // One plan per manifest file, so a manifest two collections declare is read
  // once and spliced once. Its reported path and collection identify it the
  // way `index.entries` does. A plan is made when an entry first names its
  // file, and only a plan with a value to report is kept.
  const plans = new Map<string, PlannedManifest>();
  const located = new Map<string, { abs: string; collection: string }>();
  const locate = (collection: string, abs: string, join: string): void => {
    located.set(`${collection}\u0000${reportedPath(abs, opts.base)}\u0000${join}`, { abs, collection });
  };
  for (const c of local) {
    for (const m of c.externalMetadata) {
      const join = externalMetadataJoin(m);
      if (!hasPagePlaceholder(m.file)) {
        locate(c.name, isAbsolute(m.file) ? m.file : resolve(opts.configDir, m.file), join);
        continue;
      }
      for (const page of pages) {
        const resolved = pageManifestPath(m.file, opts.configDir, page);
        if (!("outside" in resolved)) locate(c.name, resolved.abs, join);
      }
    }
  }
  const planFor = async (key: string): Promise<PlannedManifest | undefined> => {
    const where = located.get(key);
    if (where === undefined) return undefined;
    const known = plans.get(where.abs);
    if (known !== undefined) return known;
    const plan: PlannedManifest = {
      manifest: {
        file: reportedPath(where.abs, opts.base),
        collection: where.collection,
        rewritten: [],
        skipped: [],
        written: false,
      },
      path: where.abs,
      text: await readFile(where.abs, "utf8"),
      changed: false,
    };
    plans.set(where.abs, plan);
    return plan;
  };

  for (const entry of [...index.entries, ...(index.systemEntries ?? [])]) {
    const plan = await planFor(`${entry.collection}\u0000${entry.file}\u0000${entry.join}`);
    if (plan === undefined) continue;
    const data: Record<string, unknown> = {};
    for (const [key, supplied] of valuesOf(index, entry)) {
      if (supplied.file === entry.file && supplied.collection === entry.collection) {
        data[key] = supplied.value;
      }
    }
    const done = reencryptData(data, { fromKey: opts.fromKey, toKey: opts.toKey });
    for (const r of done.rewritten) {
      plan.manifest.rewritten.push({ entry: entry.spelled, ...r });
    }
    for (const s of done.skipped) {
      plan.manifest.skipped.push({ entry: entry.spelled, ...s });
    }
    for (const key of done.keys) {
      plan.text = spliceManifestValue(plan.text, {
        entry: entry.spelled,
        key,
        value: done.data[key],
        join: entry.join,
        file: plan.manifest.file,
      }).text;
      plan.changed = true;
    }
  }

  return [...plans.values()].filter(
    (p) => p.manifest.rewritten.length > 0 || p.manifest.skipped.length > 0,
  );
}

export async function runKeyRotate(opts: KeyRotateOptions): Promise<KeyRotateResult> {
  const cwd = resolve(opts.cwd ?? process.cwd());
  const env = opts.env ?? process.env;
  if (opts.to !== undefined && !isValidEncryptionKey(opts.to)) throw new KeyError(BAD_TO);
  if (opts.inputs.includes(STDIN_TOKEN)) throw new KeyError(NO_STDIN);
  const wanted = opts.collection ?? [];
  if (wanted.length > 0 && opts.inputs.length > 0) throw new KeyError(WITH_PATHS);

  const file = await readRotateConfig(opts.configPath, cwd);
  if (wanted.length > 0 && file === null) throw new KeyError(NEEDS_CONFIG);
  const { key: current, source: keySource } = resolveEncryptionKey({
    env,
    file,
    toError: toKeyError,
  });
  if (current === undefined) throw new KeyError(NO_KEY);
  const narrowed = opts.inputs.length > 0 || wanted.length > 0;

  // Only a key from the config has a config a rotation can be finished in.
  const keyFile = keySource === "config" ? file : null;
  const previous = keyFile?.encryptionKeyPrevious;
  if (
    keyFile !== null &&
    previous !== undefined &&
    (narrowed || (opts.to !== undefined && opts.to !== current))
  ) {
    throw new KeyError(unfinishedRotation(keyFile.source));
  }
  if (keySource === "env" && opts.to === undefined) throw new KeyError(ENV_NEEDS_TO);
  if (narrowed && opts.to === undefined) throw new KeyError(NARROWED_NEEDS_TO);

  // Finishing an interrupted rotation goes from the key it replaced to the one
  // the config already holds; otherwise from the current key to the new one.
  const fromKey = previous ?? current;
  const toKey = previous === undefined ? (opts.to ?? generateEncryptionKey()) : current;

  const collections =
    file === null ? [] : selectCollections(file.collections, wanted, file.source, toKeyError);
  const fromCollections = opts.inputs.length === 0;
  const systems = new Systems(file?.tools ?? {}, {
    env,
    offline: false,
    cwd: file?.dir ?? cwd,
    unset: "Rotation reads every page with an encrypted claim. Nothing was written.",
  });
  const typed = opts.inputs.map((input) => systems.named(input));
  const typedSystems = typed.filter((input) => systems.covers(input, cwd));
  const systemInputs = fromCollections ? collections.flatMap((c) => c.remote?.paths ?? []) : typedSystems;
  const inputs = fromCollections
    ? collections.flatMap((c) => c.paths)
    : typed.filter((input) => !typedSystems.includes(input));
  if (inputs.length === 0 && systemInputs.length === 0) throw new KeyError(NO_FILES);
  // One base per run, as in cite and meta: typed paths from cwd, a
  // collection's `paths:` from the config's directory.
  const base = fromCollections && file !== null ? file.dir : cwd;

  const forced = opts.as === undefined ? undefined : extractorByName(opts.as);
  if (opts.as !== undefined && forced === undefined) {
    throw new KeyError(
      `Unknown format "${opts.as}". Supported extensions: ${supportedExtensions().join(", ")}.`,
    );
  }
  const format = forced?.name;
  const exts = opts.exts ?? forced?.extensions;
  const exclude = [
    ...new Set([
      ...(opts.exclude ?? []),
      ...(fromCollections ? collections.flatMap((c) => c.exclude) : []),
    ]),
  ];
  const { files, gitignoreSkipped } = await resolveTargetSet({
    inputs,
    // A Word file's encrypted sources live in its manifest, and rotate with it.
    exts: exts ?? [...supportedExtensions(), ...CITE_ONLY_EXTENSIONS, ...systems.extensions()],
    exclude,
    cwd: base,
    allowEmpty: opts.allowEmpty,
    ...gitignoreOptions({ flag: opts.respectGitignore, onNotice: opts.onNotice }),
  });
  const refuseEmpty = (found: readonly string[]): void => {
    assertNonEmpty({
      files: [...found],
      inputs: [...inputs, ...systemInputs],
      usingStdin: false,
      allowEmpty: opts.allowEmpty,
      exclude,
      exts,
      gitignoreSkipped,
      action: "re-encrypted",
    });
  };
  if (systemInputs.length === 0) refuseEmpty(files);

  const cite = citeSection(file);
  const { root, fellBack } = rootFor(opts.root, cite, file, cwd);
  const client = opts.gitClient ?? gitClient(root);
  // A claim's history is its page's, which may not be the sources' repository.
  const pageClient = base === root ? client : (opts.gitClient ?? gitClient(base));
  // Built once, and only when a page cites an encrypted source.
  let index: Promise<SourceIndex> | undefined;
  const sourceIndex = (): Promise<SourceIndex> => {
    if (index === undefined) {
      if (fellBack) opts.onNotice?.(`No git root found; resolving src: paths from ${cwd}`);
      index = indexFor(root, client);
    }
    return index;
  };
  // The root's checkout and the declared ones, opened as an entry names them.
  const repos = reposFor(opts.repos, cite, file, cwd);
  let resolver: Promise<CheckoutResolver> | undefined;
  const checkouts = (): Promise<CheckoutResolver> =>
    (resolver ??= sourceIndex().then((rootIndex) =>
      checkoutResolver({ root, index: rootIndex, git: client }, repos, systems),
    ));

  // The manifests that own `citations` (proposal 0044): a page whose entries
  // live in one carries no ciphertext of its own, so they are read for every
  // page of the run, not only the ones the shortcut below lets through.
  const sidecars =
    file === null
      ? null
      : await loadCitationSidecars({
          collections: file.collections,
          configDir: file.dir,
          base,
          configSource: file.source,
          key: current,
          toError: toKeyError,
          // A keyless manifest (proposal 0068) keeps what a page's schemas mark.
          marks: () => configMarks(file.path, file.dir),
          // A `{page}` manifest (0058) is read for exactly the pages rotated.
          pages: files.map((rel) => resolve(base, rel)),
        });
  const manifests = new ManifestSet();

  // The pages other systems hold (proposal 0138), by the manifests' entries.
  const cited = sidecars?.systemPages(wanted.length > 0 ? collections.map((c) => c.name) : undefined) ?? [];
  const excluded = (label: string): boolean => (opts.exclude ?? []).some((pattern) => systemPatternCovers(pattern, label));
  const systemFiles = cited.filter(
    (label) => systemInputs.some((input) => systemPatternCovers(input, label)) && !excluded(label),
  );
  // A page named by its id is there to rotate, even when nothing cites it.
  const named = systemInputs.filter((input) => !isWholeSystem(input) && !excluded(input));
  if (systemInputs.length > 0) refuseEmpty([...files, ...systemFiles, ...named]);

  const planned: Planned[] = [];
  let wantsHistory = false;
  for (const rel of [...files, ...systemFiles]) {
    const path = resolve(base, rel);
    // A Word file or a page in another system holds no ciphertext itself. It is
    // read only for a claim whose hash is encrypted, since hashing it again
    // needs its text.
    const reader = format === undefined ? systems.readerOf(rel) : undefined;
    const elsewhere = systemPage(rel) !== undefined || reader !== undefined;
    const wordFile = isCiteOnly(rel);
    const before = wordFile || elsewhere ? "" : await readFile(path, "utf8");
    const page = { file: rel, content: before, ...(reader !== undefined ? { format: reader } : format === undefined || elsewhere ? {} : { format }) };
    // A page's own values first, then the entries its manifest holds.
    const sidecarWork = await rotateManifestCitations(sidecars, manifests, page, {
      root,
      fromKey,
      toKey,
      gitClient: client,
      pageGitClient: elsewhere ? (systems.history(rel) ?? noGit()) : pageClient,
      ...(elsewhere ? { readText: async () => (await requireSystemPage(systems, rel, path)).content } : {}),
      ...(wordFile && !elsewhere ? { readText: async () => requireText(rel, await readFile(path)) } : {}),
      sourceIndex,
      checkouts,
    });
    if (sidecarWork.wantsHistory && !elsewhere) wantsHistory = true;
    if (!ANY_CIPHERTEXT.test(before)) {
      if (sidecarWork.rewritten.length === 0 && sidecarWork.skipped.length === 0) continue;
      planned.push({
        page: { file: rel, rewritten: sidecarWork.rewritten, skipped: sidecarWork.skipped, written: false },
        path,
        content: before,
        changed: false,
      });
      continue;
    }
    const meta = reencryptMetadata(page, { fromKey, toKey });
    const encrypted = encryptedCitations(rel, meta.content, format);
    if (encrypted.withCommit) wantsHistory = true;
    const cited: ReencryptCitationsResult = encrypted.any
      ? await reencryptCitations(
          { ...page, content: meta.content },
          {
            root,
            fromKey,
            toKey,
            gitClient: client,
            pageGitClient: pageClient,
            sourceIndex: await sourceIndex(),
            checkouts: await checkouts(),
          },
        )
      : { content: meta.content, rewritten: [], skipped: [] };
    const rewritten: RotatedValue[] = [
      ...meta.rewritten.map((r) => ({ kind: "metadata" as const, ...r })),
      ...cited.rewritten.map((r) => ({ kind: "citation" as const, ...r })),
      ...sidecarWork.rewritten,
    ];
    const skipped: SkippedValue[] = [
      ...meta.skipped.map((s) => ({ kind: "metadata" as const, ...s })),
      ...cited.skipped.map((s) => ({ kind: "citation" as const, ...s })),
      ...sidecarWork.skipped,
    ];
    if (rewritten.length === 0 && skipped.length === 0) continue;
    planned.push({
      page: { file: rel, rewritten, skipped, written: false },
      path,
      content: cited.content,
      changed: cited.content !== before,
    });
  }

  // A pin that no longer holds is re-keyed from the lines at its commit, so a
  // citation with one wants git. Where git is not there, said once.
  if (wantsHistory && !(await client.available())) opts.onNotice?.(GIT_UNAVAILABLE_HISTORY);

  // The private half of the same documents: every local manifest of the
  // collections this run covers. Planned in memory like the pages, and
  // counted with them, so one unreadable value anywhere stops the whole run.
  const valueManifests =
    file === null
      ? []
      : await planManifests({
          collections: manifestCollections(collections, {
            fromCollections,
            files,
            base,
            configDir: file.dir,
          }),
          configDir: file.dir,
          base,
          fromKey,
          toKey,
          pages: files.map((rel) => resolve(base, rel)),
          whole: !narrowed,
        });

  const reencrypted =
    planned.reduce((n, p) => n + p.page.rewritten.length, 0) +
    valueManifests.reduce((n, m) => n + m.manifest.rewritten.length, 0);
  const skipped =
    planned.reduce((n, p) => n + p.page.skipped.length, 0) +
    valueManifests.reduce((n, m) => n + m.manifest.skipped.length, 0);
  const writePage = opts.writePage ?? ((path: string, content: string) => writeFileAtomic(path, content));

  let outcome: RotateOutcome;
  if (skipped > 0) {
    // The new key is never written beside a value it cannot decrypt, and no
    // page is written without the key: nothing at all.
    outcome = "skipped";
  } else if (opts.dryRun === true) {
    outcome = "dry-run";
  } else {
    const writesKey = !narrowed && keyFile !== null;
    // (1) The new key, with the old one beside it. A rotation being finished
    // already has both.
    if (!narrowed && keyFile !== null && previous === undefined) {
      await writeEncryptionKey({ file: keyFile, key: toKey, previous: fromKey, cwd, toError: toKeyError });
    }
    // (2) The pages, then the manifests: the citations one owns, and the
    // encrypted values another holds. Each manifest is written once,
    // however many pages it keeps entries for.
    for (const p of planned) {
      if (!p.changed) continue;
      await writePage(p.path, p.content);
      p.page.written = true;
    }
    for (const changed of manifests.changed()) await writePage(changed.path, changed.text);
    for (const m of valueManifests) {
      if (!m.changed) continue;
      await writePage(m.path, m.text);
      m.manifest.written = true;
    }
    // (3) The old key goes, now that nothing is under it.
    if (!narrowed && keyFile !== null) {
      await writeEncryptionKey({ file: keyFile, key: toKey, previous: null, cwd, toError: toKeyError });
    }
    if (narrowed) outcome = "narrowed";
    else if (!writesKey) outcome = "env";
    else outcome = previous === undefined ? "written" : "finished";
  }

  const wrote = outcome !== "skipped" && outcome !== "dry-run";
  const baseline =
    file !== null && cite.baseline !== undefined
      ? resolve(file.dir, cite.baseline)
      : join(file?.dir ?? cwd, DEFAULT_CITE_BASELINE_PATH);

  return {
    pages: planned.map((p) => p.page),
    manifests: valueManifests.map((m) => m.manifest),
    reencrypted,
    skipped,
    keyWritten: outcome === "written" || outcome === "finished",
    outcome,
    ...(keyFile === null ? {} : { configSource: keyFile.source }),
    baselineStale: wrote && existsSync(baseline),
    exitCode: skipped > 0 ? 1 : 0,
  };
}
