/**
 * A `.docx` built from its document part, so a fixture is XML a person can
 * read and a diff can show. The package is the least Word's format allows.
 */
import { writeZip } from "../../src/graph/core/zip.js";

const RELS = (target: string): string =>
  `<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="${target}"/></Relationships>`;

export function docxOf(documentXml: string, opts: { target?: string; store?: boolean; media?: Buffer } = {}): Buffer {
  const target = opts.target ?? "word/document.xml";
  return writeZip([
    { name: "_rels/.rels", data: Buffer.from(RELS(target)), store: opts.store },
    { name: target.replace(/^\//, ""), data: Buffer.from(documentXml), store: opts.store },
    ...(opts.media === undefined ? [] : [{ name: "word/media/image1.png", data: opts.media, store: true }]),
  ]);
}

const escape = (text: string): string => text.replace(/&/g, "&amp;").replace(/</g, "&lt;");

/** A document of plain paragraphs. `bold` restyles every one without changing a word. */
export function docx(paragraphs: readonly string[], opts: { bold?: boolean; code?: boolean; media?: Buffer } = {}): Buffer {
  const style = opts.code === true ? `<w:pPr><w:pStyle w:val="SourceCode"/></w:pPr>` : "";
  const run = opts.bold === true ? "<w:rPr><w:b/></w:rPr>" : "";
  const body = paragraphs
    .map((text) => `<w:p>${style}<w:r>${run}<w:t xml:space="preserve">${escape(text)}</w:t></w:r></w:p>`)
    .join("");
  return docxOf(
    `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`,
    opts.media === undefined ? {} : { media: opts.media },
  );
}
