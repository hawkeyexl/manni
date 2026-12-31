/**
 * A Notion page as lines of text (proposal 0139).
 *
 * The text follows the rule Word and Confluence pages do: one block is one
 * line, a table row joins its cells with ` | `, and formatting is dropped. A
 * code block keeps its own lines. A block's children follow it in order, so a
 * toggle, a column and a synced block are read through.
 *
 * THE RULE IS A CONTRACT. Changing how a line is built breaks every pin taken
 * under the old one, so the golden files in test/fixtures/cite/notion/ hold it
 * and a change to one is a breaking change.
 *
 * Notion's API gives no earlier version of a page, so there is no history.
 * Only reads are made, and the token goes to `api.notion.com` alone.
 */
import type { NotionToolConfig } from "../../shared/tools.js";
import { CiteError, PageReadError } from "../errors.js";
import type { SystemReader } from "../types.js";
import { answerTo, codeLines, field, list, oneLine, rowLines, text, tokenFrom, values } from "./answers.js";

const API = "https://api.notion.com/v1";
/** The API's shape is fixed by this date, whatever Notion releases next. */
const VERSION = "2026-03-11";
/** Notion's limit is by the minute, so it may ask for most of one. */
const MAX_RETRY_AFTER_MS = 60_000;

const ID = /^[0-9a-f]{32}$/;
const SITE = /(?:^|\.)notion\.(?:so|com|site)$/;

/** Blocks whose children are no part of this page: other pages, and a meeting's generated notes. */
const DROPPED = new Set(["child_page", "child_database", "meeting_notes"]);

const plain = (rich: readonly unknown[]): string => rich.map((run) => text(field(run, "plain_text"))).join("");

/** An id as `notion:` spells it, from the end of `value`, dashed or not. */
function trailingId(value: string): string | undefined {
  const id = value.replace(/-/g, "").slice(-32).toLowerCase();
  return ID.test(id) ? id : undefined;
}

/** A block's own lines, without its children's. A block with no text has none. */
function blockLines(block: unknown): string[] {
  const type = text(field(block, "type"));
  const own = field(block, type);
  if (type === "table_row") {
    return rowLines(list(own, "cells").map((cell) => oneLine(plain(Array.isArray(cell) ? (cell as unknown[]) : []))));
  }
  const said = type === "equation" ? text(field(own, "expression")) : plain(list(own, "rich_text"));
  if (type === "code") return codeLines(said);
  const line = oneLine(said);
  return line === "" ? [] : [line];
}

export function notionReader(
  config: NotionToolConfig,
  opts: { env: NodeJS.ProcessEnv; unset?: string },
): SystemReader {
  const { tokenEnv } = config;

  /** One answer's JSON, or undefined for a page that is not there. */
  const ask = async (label: string, path: string): Promise<unknown> => {
    const { status, ok, body } = await answerTo(label, `${API}${path}`, {
      authorization: `Bearer ${tokenFrom("notion", tokenEnv, opts)}`,
      headers: { "notion-version": VERSION },
      maxRetryAfterMs: MAX_RETRY_AFTER_MS,
    });
    if (status === 401) throw new CiteError(`notion: Notion refused ${tokenEnv} (HTTP 401). It may have expired.`);
    if (status === 403) {
      throw new CiteError(
        `notion: the connection ${tokenEnv} belongs to cannot read content (HTTP 403). Give it the "Read content" capability.`,
      );
    }
    if (status === 404) return undefined;
    if (status === 400 && text(field(body, "message")).includes("not a page")) {
      throw new PageReadError(`${label} names a block or a database, not a page.`);
    }
    if (!ok) throw new PageReadError(`${label} could not be read: HTTP ${String(status)}.`);
    return body;
  };

  /** Every line under a block, in order. One request per 100 blocks, and per block with children. */
  const linesUnder = async (label: string, id: string): Promise<string[]> => {
    const lines: string[] = [];
    let cursor = "";
    do {
      const from = cursor === "" ? "" : `&start_cursor=${encodeURIComponent(cursor)}`;
      const answer = await ask(label, `/blocks/${encodeURIComponent(id)}/children?page_size=100${from}`);
      // The page was there, so a part that is not would leave half a page.
      if (answer === undefined) throw new PageReadError(`${label} could not be read: HTTP 404.`);
      for (const block of list(answer, "results")) {
        if (DROPPED.has(text(field(block, "type")))) continue;
        lines.push(...blockLines(block));
        if (field(block, "has_children") === true) lines.push(...(await linesUnder(label, text(field(block, "id")))));
      }
      cursor = text(field(answer, "next_cursor"));
    } while (cursor !== "");
    return lines;
  };

  const load: SystemReader["page"] = async (id) => {
    const label = `notion:${id}`;
    if (!ID.test(id)) {
      throw new PageReadError(`${label} is not a page id. Notion's is 32 hexadecimal digits, written here without dashes.`);
    }
    const page = await ask(label, `/pages/${id}`);
    if (page === undefined || field(page, "in_trash") === true) return undefined;
    const title = values(page, "properties").find((property) => field(property, "type") === "title");
    return {
      text: (await linesUnder(label, id)).join("\n"),
      title: oneLine(plain(list(title, "title"))),
      url: text(field(page, "url")),
    };
  };

  const pages = new Map<string, ReturnType<typeof load>>();
  return {
    tokenEnv,
    page: (id) => {
      const held = pages.get(id) ?? load(id);
      pages.set(id, held);
      return held;
    },
    idOf: (input) => {
      if (input.startsWith("notion:")) return trailingId(input.slice("notion:".length));
      if (!/^https:\/\//i.test(input) || !URL.canParse(input)) return undefined;
      const { hostname, pathname, searchParams } = new URL(input);
      if (!SITE.test(hostname)) return undefined;
      // A row opened over its database is named in the query.
      return trailingId(searchParams.get("p") ?? "") ?? trailingId(pathname.replace(/\/$/, "").split("/").pop() ?? "") ?? null;
    },
  };
}
