/**
 * The systems a run can read pages from (proposal 0138): what each argument
 * names, and each page as `cite` reads it.
 *
 * A page is read once a run, and only when something asks for it. Offline, no
 * page is read at all. A page that is not there is an answer about the page.
 * Anything else that goes wrong, a refused token included, stops the run, so
 * an outage never reads as a page to stop citing.
 */
import { existsSync } from "node:fs";
import { resolve } from "node:path";
import { isWholeSystem, systemOf, systemPage } from "../../shared/systems.js";
import { configuredSystems, type ToolsConfig } from "../../shared/tools.js";
import { CiteError } from "../errors.js";
import { confluenceReader, type ConfluenceReader } from "../readers/confluence.js";
import type { GitClient, PageLines, SystemPageState } from "../types.js";

export function unconfiguredSystem(name: string): string {
  return `No system named ${name} is configured. Set tools.${name} in manni.config.yaml.`;
}

export class Systems {
  private readonly names: readonly string[];
  private readonly confluence: ConfluenceReader | undefined;
  private readonly held = new Map<string, Promise<SystemPageState>>();

  constructor(
    private readonly tools: ToolsConfig,
    private readonly opts: { env: NodeJS.ProcessEnv; offline: boolean; unset?: string },
  ) {
    this.names = configuredSystems(tools);
    this.confluence = tools.confluence === undefined ? undefined : confluenceReader(tools.confluence, opts);
  }

  has(name: string): boolean {
    return this.names.includes(name);
  }

  /** `<system>:<id>` for the address of a page on a configured site; anything else as it was. */
  named(input: string): string {
    const site = this.tools.confluence?.url;
    if (site === undefined || !input.startsWith(`${site}/`)) return input;
    const id = this.confluence?.idOf(input);
    if (id === undefined) throw new CiteError(`${input} does not name a page manni can read. Use the page's own address.`);
    return `confluence:${id}`;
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

  /** The page as `cite` reads it, asked of its system once a run. */
  read(label: string): Promise<SystemPageState> {
    const held = this.held.get(label) ?? this.load(label);
    this.held.set(label, held);
    return held;
  }

  /** The page's earlier versions, asked for only when a walk reads them. */
  history(label: string): GitClient | undefined {
    const page = systemPage(label);
    return page === undefined ? undefined : this.confluence?.history(page.id);
  }

  private async load(label: string): Promise<SystemPageState> {
    const page = systemPage(label);
    if (page === undefined || this.confluence === undefined) throw new CiteError(unconfiguredSystem(systemOf(label) ?? label));
    if (this.opts.offline) return { content: "", unread: "offline" };
    const tokenEnv = this.tools.confluence?.tokenEnv;
    const token = tokenEnv === undefined ? {} : { tokenEnv };
    const read = await this.confluence.page(page.id);
    if (read === undefined) return { content: "", unread: "not-found", ...token };
    const { text, title, version, url } = read;
    return { content: text, title, version, url, history: this.confluence.history(page.id), ...token };
  }
}

/** `<page> is not there, or <VARIABLE> cannot see it`. */
export function notThere(label: string, tokenEnv: string | undefined): string {
  return `${label} is not there, or ${tokenEnv ?? "an anonymous request"} cannot see it`;
}

/** The page's content, for a command that needs it: `show`, `add`. */
export async function requireSystemPage(systems: Systems, label: string): Promise<SystemPageState> {
  const state = await systems.read(label);
  if (state.unread === "not-found") throw new CiteError(`${notThere(label, state.tokenEnv)}.`);
  return state;
}
