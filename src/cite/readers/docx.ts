/**
 * A Word document as lines of text, which is the unit every pin is taken over
 * (proposal 0138, decision 4).
 *
 * One block is one line: a heading, a paragraph, a list item, or a table row
 * with its cells joined by ` | `. Formatting is dropped, so restyling a
 * sentence is not drift. A paragraph in a code style keeps its own lines and
 * its whitespace. Tracked changes read as if accepted.
 *
 * THE RULE IS A CONTRACT. Changing how a line is built breaks every pin taken
 * under the old one, so the golden files in test/fixtures/cite/docx/ hold it
 * and a change to one is a breaking change.
 *
 * A page is untrusted input to the job that checks it. So only the document
 * part is read, its unpacked size is capped, and a document type declaration,
 * which the format forbids, is refused before the parser sees it.
 */
import { DOMParser } from "@xmldom/xmldom";
import { inflateRawSync } from "node:zlib";

/** The most a part may unpack to. A very long book's document part is around 20 MiB. */
const MAX_PART_BYTES = 64 * 1024 * 1024;

const EOCD = 0x06054b50;
const CENTRAL = 0x02014b50;
const LOCAL = 0x04034b50;
/** The end record is 22 bytes and may be followed by a comment of up to 65535. */
const EOCD_BYTES = 22;
const EOCD_SEARCH = EOCD_BYTES + 0xffff;

/** One entry of a zip, unpacked; `undefined` when it is not there or cannot be read. */
function zipEntry(zip: Buffer, wanted: string): Buffer | undefined {
  const floor = Math.max(0, zip.length - EOCD_SEARCH);
  let end = zip.length - EOCD_BYTES;
  while (end >= floor && zip.readUInt32LE(end) !== EOCD) end--;
  if (end < floor) return undefined;

  const count = zip.readUInt16LE(end + 10);
  let at = zip.readUInt32LE(end + 16);
  for (let i = 0; i < count; i++) {
    if (zip.readUInt32LE(at) !== CENTRAL) return undefined;
    const encrypted = (zip.readUInt16LE(at + 8) & 1) === 1;
    const method = zip.readUInt16LE(at + 10);
    const packed = zip.readUInt32LE(at + 20);
    const nameEnd = at + 46 + zip.readUInt16LE(at + 28);
    const name = zip.toString("utf8", at + 46, nameEnd);
    const local = zip.readUInt32LE(at + 42);
    at = nameEnd + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
    if (name !== wanted) continue;

    if (encrypted || zip.readUInt32LE(local) !== LOCAL) return undefined;
    // The local header's own lengths: its extra field may differ from the central one's.
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + packed);
    if (method === 0) return data.length > MAX_PART_BYTES ? undefined : data;
    return method === 8 ? inflateRawSync(data, { maxOutputLength: MAX_PART_BYTES }) : undefined;
  }
  return undefined;
}

type XmlDocument = ReturnType<DOMParser["parseFromString"]>;
type XmlElement = NonNullable<XmlDocument["documentElement"]>;

function parseXml(bytes: Buffer): XmlElement | undefined {
  const text = bytes.toString("utf8");
  if (/<!DOCTYPE/i.test(text)) return undefined;
  const root = new DOMParser({
    onError: (level, message) => {
      if (level !== "warning") throw new Error(message);
    },
  }).parseFromString(text, "text/xml").documentElement;
  return root ?? undefined;
}

function children(el: XmlElement): XmlElement[] {
  const out: XmlElement[] = [];
  for (let node = el.firstChild; node !== null; node = node.nextSibling) {
    if (node.nodeType === 1) out.push(node as XmlElement);
  }
  return out;
}

function child(el: XmlElement, name: string): XmlElement | undefined {
  return children(el).find((c) => c.localName === name);
}

/** An attribute by its local name, since the prefix is the writer's choice. */
function attribute(el: XmlElement, name: string): string | undefined {
  for (const attr of Array.from(el.attributes)) {
    if (attr.localName === name || attr.name === name) return attr.value;
  }
  return undefined;
}

/** Where the package says its document part is, normally `word/document.xml`. */
function documentPart(zip: Buffer): string | undefined {
  const rels = zipEntry(zip, "_rels/.rels");
  const root = rels === undefined ? undefined : parseXml(rels);
  if (root === undefined) return undefined;
  const main = children(root).find((r) => attribute(r, "Type")?.endsWith("/officeDocument") === true);
  return main === undefined ? undefined : attribute(main, "Target")?.replace(/^\//, "");
}

/** Wrappers with no meaning of their own, around blocks or around runs. Insertions are kept: changes read as accepted. */
const TRANSPARENT = new Set([
  "body", "sdt", "sdtContent", "customXml", "smartTag", "ins", "moveTo", // around blocks or runs
  "r", "hyperlink", "fldSimple", "dir", "bdo", "ruby", "rubyBase", // around text
  "oMathPara", // around equations
]);

/** The text of a paragraph's contents, with a line break as `\n` and a tab as `\t`. */
function inlineText(el: XmlElement): string {
  let out = "";
  for (const node of children(el)) {
    const name = node.localName ?? "";
    if (name === "t") out += node.textContent ?? "";
    else if (name === "tab" || name === "ptab") out += "\t";
    else if (name === "br" || name === "cr") out += "\n";
    else if (name === "noBreakHyphen") out += "-";
    // An equation nests its operands, so its text is read whole.
    else if (name === "oMath") out += node.textContent ?? "";
    else if (TRANSPARENT.has(name)) out += inlineText(node);
    // Anything else is dropped with its contents: deletions, field codes,
    // drawings, comment and footnote references, properties.
  }
  return out;
}

/** Every run of whitespace, a no-break space included, as one space. */
function oneLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Whether a paragraph's style is a code style: `Code`, `SourceCode`, `HTMLPreformatted`. */
function isCode(p: XmlElement): boolean {
  const properties = child(p, "pPr");
  const style = properties === undefined ? undefined : child(properties, "pStyle");
  return style !== undefined && /code|preformatted/i.test(attribute(style, "val") ?? "");
}

/** Whether a tracked change deleted the paragraph's end, which joins it to the next one. */
function endDeleted(p: XmlElement): boolean {
  const properties = child(p, "pPr");
  const run = properties === undefined ? undefined : child(properties, "rPr");
  return run !== undefined && (child(run, "del") !== undefined || child(run, "moveFrom") !== undefined);
}

function rowDeleted(row: XmlElement): boolean {
  const properties = child(row, "trPr");
  return properties !== undefined && child(properties, "del") !== undefined;
}

/** The elements called `name` below `el`, through wrappers only. */
function through(el: XmlElement, name: string): XmlElement[] {
  return children(el).flatMap((c) =>
    c.localName === name ? [c] : TRANSPARENT.has(c.localName ?? "") ? through(c, name) : [],
  );
}

/** Every line of a container's blocks, in order. */
function blockLines(container: XmlElement): string[] {
  const lines: string[] = [];
  /** The text of paragraphs whose end was deleted, waiting for the one they join. */
  let carried = "";
  /** A blank block is no line. A blank line of code is: it is part of the block. */
  const push = (line: string): void => {
    if (line !== "") lines.push(line);
  };
  const walk = (el: XmlElement): void => {
    for (const node of children(el)) {
      const name = node.localName ?? "";
      if (name === "p") {
        const text = carried + inlineText(node);
        if (endDeleted(node)) {
          carried = text;
          continue;
        }
        carried = "";
        if (isCode(node)) lines.push(...text.split("\n"));
        else push(oneLine(text));
      } else if (name === "tbl") {
        for (const row of through(node, "tr")) {
          if (rowDeleted(row)) continue;
          const cells = through(row, "tc").map((cell) => oneLine(blockLines(cell).join(" ")));
          if (cells.some((cell) => cell !== "")) push(cells.join(" | "));
        }
      } else if (TRANSPARENT.has(name)) walk(node);
    }
  };
  walk(container);
  push(oneLine(carried));
  return lines;
}

/** The document's lines joined with LF, or `undefined` when it is not a Word document manni can read. */
export function docxText(bytes: Buffer): string | undefined {
  try {
    const part = documentPart(bytes);
    const xml = part === undefined ? undefined : zipEntry(bytes, part);
    const root = xml === undefined ? undefined : parseXml(xml);
    const body = root === undefined ? undefined : child(root, "body");
    return body === undefined ? undefined : blockLines(body).join("\n");
  } catch {
    // A truncated archive, an oversized part, broken XML, or nesting deep
    // enough to exhaust the stack. None of them is a document to pin.
    return undefined;
  }
}
