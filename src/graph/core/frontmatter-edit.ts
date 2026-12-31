/**
 * Surgical YAML edits (ported from docevals). Only the frontmatter block is
 * re-serialized via the `yaml` Document API — the page body is carried over
 * byte-for-byte, and untouched YAML keeps its comments and ordering. When a
 * file has no frontmatter, a new block holding only the `graph` key is created.
 * YAML frontmatter only; TOML/JSON frontmatter cannot be edited in place.
 * `writeGraphFields` routes every other format to meta's writer.
 */
import {
  Document,
  YAMLMap,
  YAMLSeq,
  isCollection,
  isMap,
  parseDocument,
  visit,
} from "yaml";
import { GraphError } from "../types.js";
import { extractorFor, metadataOf, type DocFormat } from "./analyze.js";

const GRAPH_KEY = "graph";

interface Split {
  /** The opening fence line including its newline (plus any BOM). */
  open: string;
  /** Raw YAML between the fences. */
  block: string;
  /** Everything from the closing fence to EOF, byte-identical. */
  suffix: string;
  /** Line ending style of the file. */
  eol: "\n" | "\r\n";
}

/**
 * What kind of frontmatter block a file opens with. docmeta reads TOML (+++)
 * and JSON (;;;) fences too, but only YAML is editable in place — callers
 * must not treat "unsupported" as "absent" or they will stack a second block.
 */
export function frontmatterKind(
  content: string,
): "yaml" | "unsupported" | "none" {
  const body = content.charCodeAt(0) === 0xfeff ? content.slice(1) : content;
  if (/^---(\r?\n)/.test(body)) return "yaml";
  if (/^(\+\+\+|;;;)(\r?\n)/.test(body)) return "unsupported";
  return "none";
}

function splitYamlFrontmatter(content: string, path: string): Split | null {
  // `slice` rather than `content[0]`: it yields a string for an empty input
  // too, which is the only case the index could have missed.
  const bom = content.charCodeAt(0) === 0xfeff ? content.slice(0, 1) : "";
  const body = bom ? content.slice(1) : content;
  const openMatch = /^---(\r?\n)/.exec(body);
  if (!openMatch) return null;
  const eol: "\n" | "\r\n" = openMatch[1] === "\r\n" ? "\r\n" : "\n";
  // `String.split` always yields at least one element, and the regex matched
  // `---\n` at the start, so the first line is the opening fence.
  const [openLine = "", ...rest] = body.split(/(?<=\n)/); // keep line endings
  let offset = openLine.length;
  for (const line of rest) {
    const stripped = line.replace(/\r?\n$/, "");
    if (stripped === "---" || stripped === "...") {
      const blockEnd = offset;
      return {
        open: bom + openLine,
        block: body.slice(openLine.length, blockEnd),
        suffix: body.slice(blockEnd),
        eol,
      };
    }
    offset += line.length;
  }
  throw new GraphError(`${path}: unterminated frontmatter block`);
}

export interface GraphApplyResult {
  content: string;
  /** Fields written. */
  applied: string[];
  /** Fields left alone because a human-set value exists (and no force). */
  skipped: string[];
}

/** Render every sequence under `node` flow-style: [a, b]. */
function flowSeqs(node: unknown): void {
  if (node instanceof YAMLSeq) {
    node.flow = true;
    for (const item of node.items) flowSeqs(item);
  } else if (node instanceof YAMLMap) {
    for (const item of node.items) flowSeqs(item.value);
  }
}

/** Set `value` on a map in the graph block; arrays (incl. nested) render flow. */
function setField(
  doc: Document,
  map: YAMLMap,
  field: string,
  value: unknown,
): void {
  const node = doc.createNode(value);
  flowSeqs(node);
  map.set(field, node);
}

export interface GraphApplyOptions {
  /** Overwrite values a human already set. */
  force?: boolean;
  /**
   * Keys to write at the TOP level of the frontmatter, beside `graph` rather
   * than inside it — `meta-provenance` is the one caller (proposal 0046).
   * They are always overwritten, because the caller computes each value
   * whole, and they are written even when `values` is empty. Kept in this
   * one function so a fill is still one parse and one serialization of the
   * block, and the body stays byte-identical either way.
   */
  page?: Record<string, unknown>;
}

/**
 * Apply proposed values to the top-level `graph` map of a doc's frontmatter,
 * plus any `options.page` keys beside it. Existing field values win unless
 * `force`. The body after the closing fence is byte-identical to the input.
 */
export function applyGraphFields(
  content: string,
  path: string,
  values: Record<string, unknown>,
  options: GraphApplyOptions = {},
): GraphApplyResult {
  const entries = writable(values);
  const pageEntries = Object.entries(options.page ?? {});
  if (entries.length === 0 && pageEntries.length === 0) {
    return { content, applied: [], skipped: [] };
  }

  if (frontmatterKind(content) === "unsupported") {
    throw new GraphError(
      `${path}: only YAML frontmatter can be edited (found a TOML/JSON fence)`,
    );
  }

  const split = splitYamlFrontmatter(content, path);

  if (split === null) {
    // No frontmatter — create a block holding only the graph key. Dotted
    // names nest here too, or `sections.intro.type` would become a literal key.
    // The mark stays first in the file, and the first line ending decides, so
    // a stray CRLF in pasted code does not, as meta's `createBlock` has it.
    const bom = content.charCodeAt(0) === 0xfeff ? content.slice(0, 1) : "";
    const eol = /\r?\n/.exec(content)?.[0] === "\r\n" ? "\r\n" : "\n";
    const nested: Record<string, unknown> = {};
    for (const [field, value] of entries) {
      const segments = field.split(".");
      let target = nested;
      for (const segment of segments.slice(0, -1)) {
        target[segment] ??= {};
        target = target[segment] as Record<string, unknown>;
      }
      // An undotted field is its own leaf, so `field` is the right fallback
      // rather than a stand-in: `split(".")` cannot return an empty list.
      target[segments.at(-1) ?? field] = value;
    }
    const doc = new Document({
      ...Object.fromEntries(pageEntries),
      ...(entries.length > 0 ? { graph: nested } : {}),
    });
    const graph = doc.get("graph", true);
    if (isMap(graph)) flowSeqs(graph);
    let block = doc.toString({ lineWidth: 0 });
    if (eol === "\r\n") block = block.replace(/(?<!\r)\n/g, "\r\n");
    return {
      content: `${bom}---${eol}${block}---${eol}${content.slice(bom.length)}`,
      applied: entries.map(([k]) => k),
      skipped: [],
    };
  }

  const doc = parseDocument(split.block);
  if (doc.errors.length > 0) {
    throw new GraphError(
      `${path}: cannot edit frontmatter — ${doc.errors[0]?.message ?? "parse error"}`,
    );
  }

  let graph = doc.get("graph", true);
  if (graph !== undefined && !isMap(graph)) {
    throw new GraphError(`${path}: frontmatter key "graph" is not a map`);
  }
  if (graph === undefined && entries.length > 0) {
    graph = doc.createNode({});
    doc.set("graph", graph);
  }
  const graphMap = (graph ?? doc.createNode({})) as YAMLMap;

  const { applied, skipped } = mergeFields(doc, graphMap, entries, options.force);

  // Top-level keys, after the graph map so a new `graph` sorts where it always
  // did.
  // Block style, not `flowSeqs`: this is a record a reviewer reads and edits
  // by hand, one entry per line, not a value the graph derives from.
  for (const [key, value] of pageEntries) {
    doc.set(key, doc.createNode(value));
  }

  if (applied.length === 0 && pageEntries.length === 0) {
    return { content, applied, skipped };
  }

  // Keep the page's own style: flow padding as the page writes it, and no
  // folding, so a key the fill does not touch comes back as written.
  let newBlock = doc.toString({
    flowCollectionPadding: flowPadding(doc, split.block),
    lineWidth: 0,
  });
  if (split.eol === "\r\n") newBlock = newBlock.replace(/(?<!\r)\n/g, "\r\n");
  return { content: split.open + newBlock + split.suffix, applied, skipped };
}

/**
 * Whether the page pads its flow collections, the rule meta's writer uses:
 * `[ a` is padded, `[a` is not, and an empty `[]` says nothing. The first
 * collection that decides wins. A page with none keeps yaml's default, padded.
 */
function flowPadding(doc: Document, block: string): boolean {
  let padded: boolean | undefined;
  visit(doc, (_key, node) => {
    if (!isCollection(node) || node.flow !== true || node.items.length === 0) {
      return;
    }
    if (!node.range) return;
    const start = node.range[0];
    padded = /^[[{][ \t]/.test(block.slice(start, start + 2));
    return visit.BREAK;
  });
  return padded ?? true;
}

/** The proposed values worth writing: no empty value and no empty list. */
function writable(values: Record<string, unknown>): Array<[string, unknown]> {
  return Object.entries(values).filter(
    ([, v]) =>
      v !== undefined && v !== null && !(Array.isArray(v) && v.length === 0),
  );
}

/**
 * Merge `entries` into a page's `graph` map. This is the rule for what a fill
 * may change, and both writers run it: a human-set value stays unless `force`,
 * decided at the leaf, and a non-map where a map must go is left alone.
 */
function mergeFields(
  doc: Document,
  graphMap: YAMLMap,
  entries: ReadonlyArray<[string, unknown]>,
  force: boolean | undefined,
): { applied: string[]; skipped: string[] } {
  const applied: string[] = [];
  const skipped: string[] = [];
  for (const [field, value] of entries) {
    // A dotted name addresses a nested field — `sections.<slug>.type` writes
    // into graph.sections.<slug>.type (ADR 01032). Preservation is decided at
    // the *leaf*, so filling one section's type never disturbs a value a human
    // set on the section beside it.
    const segments = field.split(".");
    // An undotted field is its own leaf, so `field` is the right fallback
    // rather than a stand-in: `split(".")` cannot return an empty list.
    const leaf = segments.at(-1) ?? field;
    let target = graphMap;
    let missingParent = false;
    for (const segment of segments.slice(0, -1)) {
      const existing = target.get(segment, true);
      if (existing === undefined) {
        const created = doc.createNode({}) as YAMLMap;
        target.set(segment, created);
        target = created;
      } else if (isMap(existing)) {
        target = existing;
      } else {
        // A non-map where a map must go: leave the author's value alone rather
        // than overwrite a shape we do not understand.
        missingParent = true;
        break;
      }
    }
    if (missingParent) {
      skipped.push(field);
      continue;
    }
    if (target.has(leaf) && !force) {
      skipped.push(field);
      continue;
    }
    setField(doc, target, leaf, value);
    applied.push(field);
  }
  return { applied, skipped };
}

/**
 * Write a proposal into a page of any format: the one writer `fill`'s real
 * write, its guard's simulation and its manifest merge all use, so what is
 * vetted is what is written.
 *
 * Markdown and MDX keep graph's YAML editor above. Every other format is
 * written by its meta extractor's `apply`, with the page's `graph` map merged
 * by the same rule, so HTML gets a `<meta name="graph">`, DITA an
 * `<othermeta>`, and a fenced AsciiDoc or reStructuredText page its fence
 * (proposal 0077 §4). A page that writer cannot take throws meta's
 * `DocmetaError`, in meta's words.
 */
export function writeGraphFields(
  content: string,
  path: string,
  format: DocFormat,
  values: Record<string, unknown>,
  options: GraphApplyOptions = {},
): GraphApplyResult {
  if (format === "markdown" || format === "mdx") {
    return applyGraphFields(content, path, values, options);
  }
  const entries = writable(values);
  const patch: Record<string, unknown> = {};
  let applied: string[] = [];
  let skipped: string[] = [];
  if (entries.length > 0) {
    // The page's map, held as a YAML document so the merge is the one the
    // Markdown writer runs on its frontmatter, not a second spelling of it.
    const doc = new Document(
      metadataOf(content, path, format).data[GRAPH_KEY] ?? {},
    );
    if (!isMap(doc.contents)) {
      throw new GraphError(`${path}: metadata key "graph" is not a map`);
    }
    ({ applied, skipped } = mergeFields(
      doc,
      doc.contents,
      entries,
      options.force,
    ));
    if (applied.length > 0) patch[GRAPH_KEY] = doc.toJS();
  }
  Object.assign(patch, options.page);
  if (Object.keys(patch).length === 0) return { content, applied, skipped };
  const apply = extractorFor(format)?.apply;
  if (apply === undefined) {
    throw new GraphError(`${path}: manni cannot write ${format} metadata`);
  }
  return { content: apply(content, patch, { filePath: path }), applied, skipped };
}

/** The doc's parsed frontmatter as plain data, `{}` when there is none. */
function frontmatterData(content: string): Record<string, unknown> {
  const split = splitYamlFrontmatter(content, "");
  if (split === null) return {};
  const doc = parseDocument(split.block);
  if (doc.errors.length > 0) return {};
  const plain = doc.toJS() as unknown;
  return plain !== null && typeof plain === "object" && !Array.isArray(plain)
    ? (plain as Record<string, unknown>)
    : {};
}

/**
 * The doc's page-level `meta-provenance` value, exactly as held — `undefined`
 * when the page has none. Uncoerced on purpose: `mergeMetaProvenance` decides
 * what a non-list means, and every key of an entry it does not know is carried
 * through, so a `docevals` entry survives a `graph fill`.
 */
export function existingMetaProvenance(content: string): unknown {
  return frontmatterData(content)["meta-provenance"];
}

/** Fields already present on the doc's `graph` map ([] when none). */
export function existingGraphFields(content: string): string[] {
  const split = splitYamlFrontmatter(content, "");
  if (split === null) return [];
  const doc = parseDocument(split.block);
  if (doc.errors.length > 0) return [];
  const graph = doc.get("graph", true);
  if (!isMap(graph)) return [];
  return graph.items
    .map((item) => {
      const value = (item.key as { value?: unknown }).value;
      return typeof value === "string" || typeof value === "number"
        ? String(value)
        : "";
    })
    .filter((k) => k.length > 0);
}
