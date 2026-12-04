/**
 * Loads and validates the `graph:` section of `manni.config.yaml`. Discovery is
 * the family's (`src/shared/config-file.ts`); validation is JSON Schema
 * (2020-12) via Ajv; defaults are applied in code afterward so the resolved
 * shape is fully typed. Mirrors the docevals config pattern.
 */
import { dirname, resolve } from "node:path";
import { parse as parseYaml } from "yaml";
import { Ajv2020 } from "ajv/dist/2020.js";
import configSchema from "./config-schema.json" with { type: "json" };
import {
  FAMILY_KEYS,
  findConfigFileSync,
  readConfigFileSync,
  type ConfigFileOptions,
} from "../../shared/config-file.js";
import type { CollectionConfig } from "../../shared/collections.js";
import { parseCollections } from "../../shared/collections.js";
import {
  PROVIDERS_KEY,
  assertKnownProvider,
  parseProviders,
  type ProvidersConfig,
} from "../../shared/providers.js";
import { BASE_IRI_KEY, parseBaseIri, resolveBaseIri } from "../../shared/base-iri.js";
import { errorMessage } from "../../shared/errors.js";
import { parseTools, type ToolsConfig } from "../../shared/tools.js";
// meta's budget, shared rather than copied, as `term fill` shares it.
import { DEFAULT_CHUNK_CHARS } from "../../meta/commands/fill-prompt.js";
import type { Severity } from "../../shared/severity.js";
import { GraphError } from "../types.js";
import { UNIFORM_COVERAGE_FIELD_NAMES } from "./coverage.js";
// Pure data module (no transformers import), so config stays Node-light.
import { DEFAULT_MODEL as DEFAULT_EMBED_MODEL } from "../embed/types.js";

export type DeriveSource =
  | "frontmatter"
  | "sections"
  | "links"
  | "tags"
  | "images"
  | "code"
  | "provenance"
  | "terms";

export type FillField =
  // SKOS concept fields
  | "label"
  | "alt-labels"
  | "broader"
  | "narrower"
  | "related-concepts"
  | "concepts"
  // iiRDS typing + negative scope (ADR 01015)
  | "type"
  | "applies-to"
  | "about-product-lifecycle"
  | "about-product-aspect"
  | "not-applicable-to"
  | "not-about-product-aspect"
  // A page's own questions, beside the graph block (proposal 0087)
  | "sample-questions";

/** The fields `fill` writes into the `graph:` block: every fill field but questions. */
export type GraphFillField = Exclude<FillField, "sample-questions">;

/** Every fillable field, in a stable order — the default `fill.fields`. */
export const ALL_FILL_FIELDS: FillField[] = [
  "label",
  "alt-labels",
  "broader",
  "narrower",
  "related-concepts",
  "concepts",
  "type",
  "applies-to",
  "about-product-lifecycle",
  "about-product-aspect",
  "not-applicable-to",
  "not-about-product-aspect",
  "sample-questions",
];

/** Maps published-site routes back to source files. */
export interface RouteMapping {
  /** Site prefix, normalized: leading `/`, no trailing `/`; `""` = site root. */
  basePath: string;
  /** Repo-relative directory routes resolve into (no trailing slash). */
  root: string;
  /** Extensions to try when the route names a page without one. */
  extensions: string[];
  /** Basenames to try for directory routes (`/docs/actions/`). */
  indexFiles: string[];
  /**
   * BCP-47 tag labelling every document under `root` (ADR 01037). A page's own
   * `lang`/`language` frontmatter wins; absent that, the nearest enclosing
   * route that declares one applies. Omitted, the route says nothing about
   * language.
   */
  language?: string;
}

export interface GraphConfig {
  /**
   * The family's document sets, from the file's top-level `collections:`
   * (proposal 0041). `[]` when the key is absent or no file governs the run.
   */
  collections: CollectionConfig[];
  /**
   * The config file as the user would name it, for messages; `null` when no
   * file governs the run and every value is a built-in default.
   */
  configSource: string | null;
  /**
   * `graph.provider`, or `null` when unset: the family's `providers.provider`
   * decides then, and `auto` (detect) after it. `--provider` wins over it and
   * `--local` overrides both (proposal 0051 §3).
   */
  provider: string | null;
  /**
   * The model within the provider, or `null` for the provider's own default.
   * manni pins no model: the inference library chooses, and the model it
   * resolves to is what every cache key names. Not `embed.model`, which is a
   * local embedding model id and has nothing to do with a provider.
   */
  model: string | null;
  /**
   * The family's top-level `providers:`: the provider and model every tool
   * falls back to, and the connection settings for each provider. `{}` when
   * the file declares none, or no file governs the run.
   */
  providers: ProvidersConfig;
  /**
   * The family's top-level `tools:`, read for `tools.flare`. `{}` when the
   * file declares none, or no file governs the run.
   */
  tools: ToolsConfig;
  /**
   * The family's top-level `baseIri:` (proposal 0128), normalized: a trailing
   * slash unless it ends in `/` or `:`, and `urn:manni:graph:` when unset.
   */
  baseIri: string;
  /** Output path of the built Turtle file, relative to configDir. */
  out: string;
  /**
   * `graph.authoring` (proposal 0110): whether a build carries author-facing
   * content, the strategy records and every value a page's schemas mark
   * `x-manni-location: external`. Default `true`. `--no-authoring` sets it
   * `false` for one run.
   */
  authoring: boolean;
  routes: RouteMapping[];
  /**
   * Golden-set files, as the config names them, relative to `configDir`
   * (proposal 0087). `check` asks their questions beside each page's.
   */
  questionFiles: string[];
  build: { derive: DeriveSource[] };
  /** Graph-level SHACL validation (`manni graph check`). */
  check: {
    /** Shapes .ttl paths; empty = the shapes bundled with manni. */
    shapes: string[];
    /**
     * Each page's `sample-questions`, asked through the retrieval `search`
     * uses (proposal 0086 §7). A page outside the `top` results for its own
     * question is a finding at `severity`; `off` reports none of them.
     * `foundThreshold` fails the run when the share of reviewed questions
     * found falls below it, a percentage; `null` sets no rate gate
     * (proposal 0087).
     */
    questions: {
      top: number;
      severity: Severity | "off";
      foundThreshold: number | null;
      /**
       * Fails the run when the share of reviewed questions that
       * `graph retrieve` cites falls below it, a percentage; `null` sets no
       * gate (proposal 0090). It applies only when a chunk artifact sits
       * beside the graph.
       */
      citedThreshold: number | null;
    };
  };
  provenance: {
    /**
     * Emit qualified attribution/association nodes with roles.
     *
     * The one provenance setting left. `git` was tri-state until proposal
     * 0051 §6: git history is *detected* now, used wherever git can run over a
     * repository and degraded to a warning where it cannot (graph ADR 01010's
     * `"auto"`, minus the switch). `qualified` stays because it switches what
     * is written, not what is discovered.
     */
    qualified: boolean;
  };
  fill: {
    temperature: number;
    /**
     * Stop after this many inference calls; `null` (the default) is
     * unbounded. One page is one turn, and a cached proposal spends none.
     * Replaces the dollar cap graph ADR 01027 found unenforceable, as docevals
     * ADR 01019 replaced its own (proposal 0051 §3).
     */
    maxTurns: number | null;
    cacheDir: string;
    fields: FillField[];
    /**
     * Minimum model self-confidence (0..1) to write a proposed field; below
     * this it is reported but not written (ADR 01015). Default 0.7. Named as
     * meta, docevals and tracevals name it (proposal 0051 §3).
     */
    confidenceThreshold: number;
    /** Record the page-level meta-provenance on filled docs (proposal 0046). */
    writeProvenance: boolean;
    /** Reject proposals that would violate the SHACL shapes contract. */
    validateGraph: boolean;
    /** Also propose per-section metadata (ADR 01032). Opt-in: more output. */
    sections: boolean;
    /** The largest body piece one question request sends (proposal 0087). */
    chunkChars: number;
    /** Send nothing off this machine: a downloaded local model, or none. */
    offline: boolean;
    questions: {
      /** Draft until a page has this many questions, reviewed or drafted. */
      perPage: number;
    };
  };
  stats: {
    /**
     * Per-field minimum coverage percentages (0–100) enforced under
     * `stats --check`. Resolved shape is always a map; a uniform number in the
     * config expands across every measured field. Default `{}` gates nothing.
     * See ADR 01011.
     */
    coverageThreshold: Record<string, number>;
  };
  embed: {
    /**
     * Embedding model id (ADR 01020). An open string, not an enum: the
     * documented table is the *tested* set, not the permitted set, so a newer
     * model works without a manni release.
     */
    model: string;
    /** Weight quantization. `q8` keeps int32 accumulation, which is associative. */
    dtype: string;
    /**
     * Directory the sidecars are written into (ADR 01038). One file per
     * language, named by `vectorIndexFilename`, so this is a directory rather
     * than the single path it was before the fan-out. Resolved from the
     * working directory, as `out` is. Undefined means the index directory,
     * which is why it has no default here.
     */
    out: string | undefined;
    /**
     * Per-language model overrides, keyed by BCP-47 tag (ADR 01038). A German
     * corpus embedded with an English-only model returns confident, meaningless
     * vectors and fails nothing, so this is the knob that makes the fan-out
     * worth having. Unset languages use `model`/`dtype`.
     */
    byLanguage: Record<string, { model?: string; dtype?: string }>;
    /** Per-text vector cache, keyed on text+model+dtype. */
    cacheDir: string;
  };
  export: {
    /** iiRDS package export metadata (ADR 01017); all fields optional. */
    iirds: {
      /** Package title; when absent the exporter uses a default. */
      title?: string;
      /** Creator organization name → a Creator iirds:Party + vcard:Organization. */
      creator?: string;
      /** iiRDS version literal written to the package. Default "1.3". */
      version: "1.2" | "1.3";
    };
    /** The chunk artifact (proposal 0090). */
    chunks: {
      /**
       * A docevals JSON report, as the config names it, relative to
       * `configDir`. It fills each provenance record's `evals`; `null` leaves
       * every one `null`. `--evals` overrides it.
       */
      evals: string | null;
    };
    /**
     * `llms.txt` (proposal 0090), or `null` when the section is absent.
     * `graph export llms` needs `title` and `origin`, and `graph publish`
     * writes the file only when the section exists.
     */
    llms: { title?: string; summary?: string; origin?: string } | null;
  };
  /**
   * The optional sections `graph publish` runs a step for only when the
   * config declares them: `embed` and `export.iirds`. Their keys all have
   * defaults, so the resolved values cannot say whether a section was written.
   */
  declared: { embed: boolean; iirds: boolean };
  /**
   * The retrieval defaults the chunk manifest hands every host (proposal
   * 0090). `withhold` is applied at export too: a passage it names is left
   * out of the rows and listed in the manifest.
   */
  retrieve: {
    seeds: number;
    depth: number;
    maxChars: number;
    withhold: WithholdReason[];
  };
  /**
   * What `graph serve` sends over MCP. `maxChars` caps one answer, its JSON
   * as characters: past it, passages go out as references, then edges go.
   */
  serve: { maxChars: number };
  /** Absolute path of the loaded config file. */
  configPath: string;
  /** Directory containing the config file; relative paths resolve against it. */
  configDir: string;
}

/**
 * Why a passage is left out of what retrieval serves (proposal 0090):
 * `drifted`, a pin at error severity, and `failing`, a current eval verdict
 * that failed or errored.
 */
export type WithholdReason = "drifted" | "failing";

/** The family config file; this tool reads its `graph:` key. */
export const DEFAULT_CONFIG_FILENAME = "manni.config.yaml";
/** The tool's key in the family file. */
export const CONFIG_SECTION = "graph";
/** The family's top-level key for document sets (proposal 0041). */
const COLLECTIONS_KEY = "collections";

/**
 * Where the metadata tool's configuration reference documents `collections:`.
 * The literal docevals', cite's and meta's config modules carry, repeated
 * because those modules are theirs.
 */
const CONFIG_REF =
  "https://hawkeyexl.github.io/manni/meta/reference/configuration/";

/**
 * The keys proposal 0041 moved out of `graph:` and up to the family level.
 * Refused rather than aliased, as meta, cite and docevals refuse theirs: an
 * alias would be a second place to declare a document set that is meant to be
 * declared once. Checked before Ajv, which would call them unknown keys.
 */
const MOVED_KEYS = ["inputs", "exclude"] as const;

/** The anchor of `baseIri:` on that configuration reference page. */
const BASE_IRI_ANCHOR = "base-iri";

export const ALL_DERIVE_SOURCES: DeriveSource[] = [
  "frontmatter",
  "sections",
  "links",
  "tags",
  "images",
  "code",
  "provenance",
  "terms",
];

/**
 * Default candidates for extensionless link targets (routes AND relative
 * links), and the extensions that name a document rather than an asset.
 * Markdown first, so a tree holding `install.md` and a built `install.html`
 * resolves a pretty URL to the source. No `.xml`: a link to `pom.xml` is an
 * asset, as a walk never collects one (proposal 0077 §3). A MadCap Flare
 * snippet, TOC and browse sequence come last, so a broken include is a broken
 * link (proposal 0125).
 */
export const DEFAULT_LINK_EXTENSIONS = [
  ".md",
  ".mdx",
  ".markdown",
  ".html",
  ".htm",
  ".adoc",
  ".asciidoc",
  ".rst",
  ".dita",
  ".ditamap",
  ".flsnp",
  ".fltoc",
  ".flbrs",
];
export const DEFAULT_INDEX_FILES = ["index", "README"];

/** `/docs/` -> `/docs`; `/` or `` -> `` (site root). */
function normalizeBasePath(basePath: string): string {
  let out = basePath.trim();
  if (!out.startsWith("/")) out = `/${out}`;
  out = out.replace(/\/+$/, "");
  return out;
}

const ajv = new Ajv2020({ allErrors: true, allowUnionTypes: true });
const validateConfig = ajv.compile(configSchema);

/** One `routes:` entry as the file spells it; only `root` is required. */
interface RawRouteMapping {
  basePath?: string;
  root: string;
  extensions?: string[];
  indexFiles?: string[];
  language?: string;
}

/**
 * The config file's own shape, in its own spelling.
 *
 * Ajv has already validated `raw` against `config-schema.json` by the time this
 * is used, so the optionality here is the schema's, not a guess. Declaring it is
 * what lets `parseConfigSection` read the file without an `any` — and an `any`
 * here would be the worst place for one, since every default in the tool flows
 * through this function. `RawDocevalsConfig` is the same declaration in the
 * evals tool.
 */
interface RawGraphConfig {
  provider?: string;
  model?: string;
  out?: string;
  authoring?: boolean;
  routes?: RawRouteMapping[];
  questionFiles?: string[];
  build?: { derive?: DeriveSource[] };
  check?: {
    shapes?: string[];
    questions?: {
      top?: number;
      severity?: Severity | "off";
      foundThreshold?: number | null;
      citedThreshold?: number | null;
    };
  };
  provenance?: { qualified?: boolean };
  stats?: { coverageThreshold?: number | Record<string, number> };
  fill?: {
    temperature?: number;
    maxTurns?: number | null;
    cacheDir?: string;
    confidenceThreshold?: number;
    writeProvenance?: boolean;
    validateGraph?: boolean;
    fields?: FillField[];
    sections?: boolean;
    chunkChars?: number;
    offline?: boolean;
    questions?: { perPage?: number };
  };
  embed?: {
    model?: string;
    dtype?: string;
    out?: string;
    cacheDir?: string;
    byLanguage?: Record<string, { model?: string; dtype?: string }>;
  };
  export?: {
    iirds?: { title?: string; creator?: string; version?: "1.2" | "1.3" };
    chunks?: { evals?: string | null };
    llms?: { title?: string; summary?: string; origin?: string };
  };
  retrieve?: { seeds?: number; depth?: number; maxChars?: number; withhold?: WithholdReason[] };
  serve?: { maxChars?: number };
}

/**
 * One Ajv error, as a line a reader can act on.
 *
 * Ajv reports an unknown key against the *parent* object, so the bare message
 * ("must NOT have additional properties") leaves the reader to diff their file
 * against the schema to find which key it meant. Name it, as docevals does
 * (PR #10): the common case here is a key that was removed — `version:`,
 * `provenance.git:` and `fill.provider:` after proposal 0051 — and a message
 * that makes you guess is one people work around.
 *
 * The path is the one the user writes. Ajv validates the `graph:` section on its
 * own, so its `instancePath` starts inside it; `/graph` goes back on the front,
 * so a reader can find `/graph/fill` in `manni.config.yaml` without translating.
 */
function configErrorLine(e: {
  instancePath: string;
  keyword: string;
  params: unknown;
  message?: string | undefined;
}): string {
  const extra =
    e.keyword === "additionalProperties"
      ? (e.params as { additionalProperty?: string }).additionalProperty
      : undefined;
  const where = `/${CONFIG_SECTION}${e.instancePath}`;
  return extra === undefined
    ? `  ${where}: ${e.message ?? "is invalid"}`
    : `  ${where}: unknown key "${extra}"`;
}

/**
 * Normalize `stats.coverageThreshold` to a per-field map. Ajv has already
 * validated the input as a number, an object of known fields, or absent; a
 * uniform number expands across every field it gates, which is every measured
 * field but `sample-questions`, so the resolved shape is always a map
 * (default `{}`).
 */
function resolveCoverageThreshold(
  raw: number | Record<string, number> | undefined,
): Record<string, number> {
  if (raw == null) return {};
  if (typeof raw === "number")
    return Object.fromEntries(UNIFORM_COVERAGE_FIELD_NAMES.map((f) => [f, raw]));
  return { ...raw };
}

/** What the file the section came from carries beside it. */
export interface ConfigFileContext {
  /** The file as the user would name it, for messages. */
  source: string;
  /** The file's top-level `collections:`. */
  collections: CollectionConfig[];
  /** The file's top-level `providers:`; `{}` when it declares none. */
  providers?: ProvidersConfig;
  /** The file's top-level `tools:`; `{}` when it declares none. */
  tools?: ToolsConfig;
  /** The file's top-level `baseIri:`, as written; absent when unset. */
  baseIri?: string;
}

/**
 * Parse and validate config YAML text. A document with a `graph:` key is a family
 * file, so its top-level `collections:` is read too; anything else is the
 * tool's section on its own.
 */
export function parseConfig(text: string, configPath: string): GraphConfig {
  let raw: unknown;
  try {
    raw = parseYaml(text);
  } catch (e) {
    throw new GraphError(
      `Invalid YAML in ${configPath}: ${errorMessage(e)}`,
    );
  }
  if (raw == null) return parseConfigSection(null, configPath);
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new GraphError(`Invalid config in ${configPath}: root must be an object`);
  }
  const doc = raw as Record<string, unknown>;
  // Any family key marks a family file, as the shared loader reads it.
  const wrapped = [CONFIG_SECTION, ...FAMILY_KEYS].some((key) => Object.hasOwn(doc, key));
  const toError = (message: string): Error => new GraphError(message);
  // The family keys, parsed as the shared loader parses them, so a config
  // built from text selects from the same collections, and the same
  // providers, a discovered file would.
  const collections = Object.hasOwn(doc, COLLECTIONS_KEY)
    ? parseCollections(doc[COLLECTIONS_KEY], configPath, toError)
    : [];
  const providers = Object.hasOwn(doc, PROVIDERS_KEY)
    ? parseProviders(
        doc[PROVIDERS_KEY],
        configPath,
        dirname(resolve(configPath)),
        toError,
      )
    : {};
  const tools = wrapped ? parseTools(doc.tools, configPath, toError) : {};
  const baseIri = Object.hasOwn(doc, BASE_IRI_KEY)
    ? { baseIri: parseBaseIri(doc[BASE_IRI_KEY], configPath, toError) }
    : {};
  return parseConfigSection(wrapped ? doc[CONFIG_SECTION] : doc, configPath, {
    source: configPath,
    collections,
    providers,
    tools,
    ...baseIri,
  });
}

/**
 * Validate the tool's section. `raw` is what sat under `graph:` in a family
 * file, or the whole document of an explicit path with no wrapper key.
 * Messages name `configPath`; relative paths in the config resolve against its
 * directory. `file` carries the family keys; absent, the section is its own
 * source and declares no collections.
 *
 * `null` is an empty section, which is every default: a `graph:` key somebody
 * added while migrating and has not filled in yet is a config, not an error.
 */
export function parseConfigSection(
  raw: unknown,
  configPath: string,
  file: ConfigFileContext = { source: configPath, collections: [] },
): GraphConfig {
  if (raw == null) raw = {};
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new GraphError(
      `Invalid config in ${configPath}: root must be an object`,
    );
  }
  for (const key of MOVED_KEYS) {
    if (Object.hasOwn(raw as Record<string, unknown>, key)) {
      throw new GraphError(
        `${file.source}: "${key}" is no longer a graph key. Document sets are declared once for every tool, under a top-level collections: list. See ${CONFIG_REF}#${COLLECTIONS_KEY}`,
      );
    }
  }
  // Moved to the top level by proposal 0128, and refused rather than read: a
  // second value would mint a second set of ids for the same pages.
  if (Object.hasOwn(raw as Record<string, unknown>, BASE_IRI_KEY)) {
    throw new GraphError(
      `${file.source}: "${BASE_IRI_KEY}" is no longer a graph key. Node IRIs start from one top-level ${BASE_IRI_KEY}: key. See ${CONFIG_REF}#${BASE_IRI_ANCHOR}`,
    );
  }
  if (!validateConfig(raw)) {
    const details = (validateConfig.errors ?? [])
      .map((e) => configErrorLine(e))
      .join("\n");
    throw new GraphError(`Invalid config in ${configPath}:\n${details}`);
  }

  // Past this point Ajv has validated `raw` against config-schema.json, so the
  // shape is known-good and reading fields off it is safe. The cast is to that
  // shape, spelled out once in `RawGraphConfig`, rather than to `any`: the file's
  // optionality is then the schema's and every default below is checked.
  const r = raw as RawGraphConfig;
  const abs = resolve(configPath);
  const dir = dirname(abs);

  // The name is checked here, with the message `manni meta fill` gives, so a
  // typo is caught by every verb and not only the one that reaches a model.
  // Whether a model has a provider to own it waits for the flags: a
  // `--provider`, or the family's `providers.provider`, can supply the
  // provider a configured model needs.
  const provider: string | null = r.provider ?? null;
  if (provider !== null) {
    assertKnownProvider(provider, (message) => new GraphError(message));
  }

  return {
    collections: file.collections,
    configSource: file.source,
    provider,
    model: r.model ?? null,
    providers: file.providers ?? {},
    tools: file.tools ?? {},
    baseIri: resolveBaseIri(file.baseIri),
    out: r.out ?? "graph/graph.ttl",
    authoring: r.authoring ?? true,
    routes: (r.routes ?? []).map((m) => ({
      basePath: normalizeBasePath(m.basePath ?? "/"),
      root: m.root
        .replace(/\\/g, "/")
        .replace(/^\.\//, "")
        .replace(/\/+$/, ""),
      extensions: m.extensions ?? [...DEFAULT_LINK_EXTENSIONS],
      indexFiles: m.indexFiles ?? [...DEFAULT_INDEX_FILES],
      ...(m.language === undefined ? {} : { language: m.language }),
    })),
    questionFiles: r.questionFiles ?? [],
    build: {
      derive: r.build?.derive ?? [...ALL_DERIVE_SOURCES],
    },
    check: {
      // Empty means: use the shapes bundled with manni (see bundledShapesPath).
      shapes: r.check?.shapes ?? [],
      questions: {
        top: r.check?.questions?.top ?? 5,
        severity: r.check?.questions?.severity ?? "warning",
        foundThreshold: r.check?.questions?.foundThreshold ?? null,
        citedThreshold: r.check?.questions?.citedThreshold ?? null,
      },
    },
    provenance: {
      qualified: r.provenance?.qualified ?? true,
    },
    stats: {
      coverageThreshold: resolveCoverageThreshold(r.stats?.coverageThreshold),
    },
    fill: {
      temperature: r.fill?.temperature ?? 0,
      maxTurns: r.fill?.maxTurns ?? null,
      cacheDir: r.fill?.cacheDir ?? ".manni/graph/cache",
      fields: r.fill?.fields ?? [...ALL_FILL_FIELDS],
      confidenceThreshold: r.fill?.confidenceThreshold ?? 0.7,
      writeProvenance: r.fill?.writeProvenance ?? true,
      validateGraph: r.fill?.validateGraph ?? true,
      sections: r.fill?.sections ?? false,
      chunkChars: r.fill?.chunkChars ?? DEFAULT_CHUNK_CHARS,
      offline: r.fill?.offline ?? false,
      questions: { perPage: r.fill?.questions?.perPage ?? 3 },
    },
    embed: {
      model: r.embed?.model ?? DEFAULT_EMBED_MODEL,
      dtype: r.embed?.dtype ?? "q8",
      out: r.embed?.out,
      cacheDir: r.embed?.cacheDir ?? ".manni/graph/embed-cache",
      byLanguage: r.embed?.byLanguage ?? {},
    },
    export: {
      iirds: {
        title: r.export?.iirds?.title,
        creator: r.export?.iirds?.creator,
        version: r.export?.iirds?.version ?? "1.3",
      },
      chunks: { evals: r.export?.chunks?.evals ?? null },
      llms: r.export?.llms ?? null,
    },
    declared: { embed: r.embed !== undefined, iirds: r.export?.iirds !== undefined },
    retrieve: {
      seeds: r.retrieve?.seeds ?? 3,
      depth: r.retrieve?.depth ?? 1,
      maxChars: r.retrieve?.maxChars ?? 12000,
      withhold: r.retrieve?.withhold ?? [],
    },
    serve: { maxChars: r.serve?.maxChars ?? 40000 },
    configPath: abs,
    configDir: dir,
  };
}

const CONFIG_FILE: ConfigFileOptions = {
  section: CONFIG_SECTION,
  // The tool was `dockg` before it joined the family (proposal 0051 §7), but
  // it published no config file under that old name, so — like cite, a11y and
  // docevals — there is no pre-family filename to read (proposal 0051 §2).
  legacyNames: [],
  toError: (message) => new GraphError(message),
};

/**
 * Load config from an explicit path, or discover the family file from the
 * working directory upward (`src/shared/config-file.ts`: `manni.config.yaml`
 * read at its `graph:` key). With no config file present, built-in defaults
 * apply.
 */
export function loadConfig(path?: string, cwd = process.cwd()): GraphConfig {
  const file = path
    ? readConfigFileSync(path, cwd, CONFIG_FILE)
    : findConfigFileSync(cwd, CONFIG_FILE);
  if (file === null) return defaultConfig(cwd);
  return parseConfigSection(file.value, file.path, {
    source: file.source,
    collections: file.collections,
    ...(file.providers === undefined ? {} : { providers: file.providers }),
    tools: file.tools,
    ...(file.baseIri === undefined ? {} : { baseIri: file.baseIri }),
  });
}

/**
 * Every built-in default, with no file behind it: what a run gets when
 * discovery finds nothing, or under `--no-config`. It declares no collections,
 * so such a run reads only the paths it was given.
 */
export function defaultConfig(cwd = process.cwd()): GraphConfig {
  return {
    ...parseConfigSection(null, resolve(cwd, DEFAULT_CONFIG_FILENAME)),
    configSource: null,
  };
}

export interface RunConfigOptions {
  /** `-c/--config`. */
  configPath?: string;
  /** `--no-config`: skip discovery and run on the built-in defaults. */
  noConfig?: boolean;
  /** Positional paths; checked here only for how they combine with `collection`. */
  paths?: string[];
  /** `--collection <name>`, repeatable. */
  collection?: string[];
}

/**
 * The config a command runs under. `--collection` names something only a
 * config can define and selects a set the operator did not type, so pairing it
 * with paths is refused before discovery, and the message is about the flags
 * rather than about whatever the walk found.
 */
export function loadRunConfig(
  opts: RunConfigOptions,
  cwd = process.cwd(),
): GraphConfig {
  assertCollectionWithoutPaths(opts.collection, opts.paths);
  return opts.noConfig ? defaultConfig(cwd) : loadConfig(opts.configPath, cwd);
}

/** The message meta, cite and docevals give, in graph's error class. */
export function assertCollectionWithoutPaths(
  collection: readonly string[] | undefined,
  paths: readonly string[] | undefined,
): void {
  if ((collection ?? []).length > 0 && (paths ?? []).length > 0) {
    throw new GraphError(
      "--collection selects a configured collection; it cannot be combined with paths.",
    );
  }
}
