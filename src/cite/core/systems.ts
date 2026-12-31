/**
 * The systems a run can read pages from, and the readers of the operator's own
 * (proposal 0138): what each argument names, and each page as `cite` reads it.
 *
 * A page is read once a run, and only when something asks for it. Offline, no
 * page is read at all. A page that is not there is an answer about the page.
 * Anything else that goes wrong, a refused token included, stops the run, so
 * an outage never reads as a page to stop citing.
 */
import { existsSync, statSync } from "node:fs";
import { resolve } from "node:path";
import { isWholeSystem, systemOf, systemPage } from "../../shared/systems.js";
import { configuredSystems, readerExtensions, readerOf, type ToolsConfig } from "../../shared/tools.js";
import { CiteError } from "../errors.js";
import { commandText } from "../readers/command.js";
import { confluenceReader } from "../readers/confluence.js";
import { notionReader } from "../readers/notion.js";
import type { GitClient, PageLines, SystemPageState, SystemReader } from "../types.js";

export function unconfiguredSystem(name: string): string {
  return `No system named ${name} is configured. Set tools.${name} in manni.config.yaml.`;
}

export class Systems {
  private readonly names: readonly string[];
  /** The systems manni reads itself, by name. */
  private readonly builtIn = new Map<string, SystemReader>();
  private readonly held = new Map<string, Promise<SystemPageState>>();

  constructor(
    private readonly tools: ToolsConfig,
    /** `cwd` is where a reader's command runs: the config file's directory. */
    private readonly opts: { env: NodeJS.ProcessEnv; offline: boolean; cwd: string; unset?: string },
  ) {
    this.names = configuredSystems(tools);
    if (tools.confluence !== undefined) this.builtIn.set("confluence", confluenceReader(tools.confluence, opts));
    if (tools.notion !== undefined) this.builtIn.set("notion", notionReader(tools.notion, opts));
  }

  has(name: string): boolean {
    return this.names.includes(name);
  }

  /** The reader for a file's extension, by its key. */
  readerOf(path: string): string | undefined {
    return systemPage(path) === undefined ? readerOf(this.tools, path) : undefined;
  }

  /** Whether no system is asked for a page. */
  get offline(): boolean {
    return this.opts.offline;
  }

  /** Whether a system's earlier versions can be read. A command prints the page as it is, and Notion gives no other. */
  keepsVersions(name: string): boolean {
    return this.builtIn.get(name)?.history !== undefined;
  }

  /** The variable a system's token comes from. */
  tokenEnv(name: string): string | undefined {
    return this.builtIn.get(name)?.tokenEnv;
  }

  /** Every extension a reader takes, with its dot. */
  extensions(): string[] {
    return readerExtensions(this.tools);
  }

  /** Whether the page is read through here: it is in another system, or a reader takes its extension. */
  reads(label: string): boolean {
    return systemPage(label) !== undefined || this.readerOf(label) !== undefined;
  }

  /** `<system>:<id>` for the address of a page on a configured site; anything else as it was. */
  named(input: string): string {
    for (const [name, reader] of this.builtIn) {
      const id = reader.idOf(input);
      if (id === null) throw new CiteError(`${input} does not name a page manni can read. Use the page's own address.`);
      if (id !== undefined) return `${name}:${id}`;
    }
    return input;
  }

  /** Whether an input names pages of a system, rather than a file. */
  covers(input: string, cwd: string): boolean {
    const system = systemOf(input);
    if (system === undefined || (systemPage(input) === undefined && !isWholeSystem(input))) return false;
    if (this.has(system)) return true;
    if (existsSync(resolve(cwd, input))) return false;
    throw new CiteError(unconfiguredSystem(system));
  }

  /**
   * One page argument, already split into a page and its lines. `system:12345`
   * splits as line 12345 of a file named after the system, so it is put back
   * together here, where the configured systems are known.
   */
  argument(page: string, lines: PageLines | undefined, cwd: string): { page: string; lines?: PageLines } {
    if (lines !== undefined && lines.start === lines.end) {
      const whole = `${page}:${String(lines.start)}`;
      if (systemPage(whole) !== undefined && (this.has(page) || !existsSync(resolve(cwd, page)))) {
        this.covers(whole, cwd);
        return { page: whole };
      }
    }
    const label = this.named(page);
    this.covers(label, cwd);
    return { page: label, ...(lines === undefined ? {} : { lines }) };
  }

  /** The page as `cite` reads it, asked for once a run. `path` is where a file is. */
  read(label: string, path?: string): Promise<SystemPageState> {
    // A file is held by where it is: a page and a source may spell it differently.
    const held = this.held.get(path ?? label) ?? this.load(label, path);
    this.held.set(path ?? label, held);
    return held;
  }

  /** The page's earlier versions, asked for only when a walk reads them. */
  history(label: string): GitClient | undefined {
    const page = systemPage(label);
    return page === undefined ? undefined : this.builtIn.get(page.system)?.history?.(page.id);
  }

  private async load(label: string, path: string | undefined): Promise<SystemPageState> {
    const page = systemPage(label);
    const reader = page === undefined ? this.readerOf(label) : page.system;
    const command = reader === undefined ? undefined : this.tools.readers?.[reader];
    if (page === undefined && path !== undefined && !(statSync(path, { throwIfNoEntry: false })?.isFile() ?? false)) {
      throw new CiteError(`File not found: "${label}". Check the path. Named paths resolve from the working directory.`);
    }
    // A file is here, so reading one asks nothing of the network.
    if (page !== undefined && this.opts.offline && this.has(page.system)) return { content: "", unread: "offline" };
    const input = page?.id ?? path;
    if (reader !== undefined && command !== undefined && input !== undefined) {
      return { content: await commandText(label, command, input, this.opts.cwd), reader };
    }
    const system = page === undefined ? undefined : this.builtIn.get(page.system);
    if (page === undefined || system === undefined) throw new CiteError(unconfiguredSystem(systemOf(label) ?? label));
    const token = system.tokenEnv === undefined ? {} : { tokenEnv: system.tokenEnv };
    const read = await system.page(page.id);
    if (read === undefined) return { content: "", unread: "not-found", ...token };
    const { text, ...about } = read;
    const history = system.history?.(page.id);
    return { content: text, ...about, ...(history === undefined ? { reader: page.system } : { history }), ...token };
  }
}

/** Said once when a claim would have had a baseline to read, and its reader has none. */
export function noVersionsNotice(reader: string): string {
  return `${reader} keeps no earlier versions manni can read, so its pages are checked without history: no reanchored claims, no diffs.`;
}

/**
 * `<page> is not there, or <VARIABLE> cannot see it`. Notion gives one answer
 * for a deleted page and for one nobody shared, and sharing it is the usual fix.
 */
export function notThere(label: string, tokenEnv: string | undefined, system = systemOf(label)): string {
  if (system === "notion" && tokenEnv !== undefined) {
    return `${label} is not there, or is not shared with the connection ${tokenEnv} belongs to`;
  }
  return `${label} is not there, or ${tokenEnv ?? "an anonymous request"} cannot see it`;
}

/** The page's content, for a command that needs it: `show`, `add`. */
export async function requireSystemPage(systems: Systems, label: string, path?: string): Promise<SystemPageState> {
  const state = await systems.read(label, path);
  if (state.unread === "not-found") throw new CiteError(`${notThere(label, state.tokenEnv)}.`);
  return state;
}
