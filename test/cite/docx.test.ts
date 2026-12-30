/**
 * The Word text rule (proposal 0138, decision 4). The golden files are a
 * contract: a pin is a hash of these lines, so a change to one breaks every
 * pin made under it and is a breaking change.
 */
import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { docxText } from "../../src/cite/readers/docx.js";
import { writeZip } from "../../src/graph/core/zip.js";
import { docx, docxOf } from "../helpers/docx.js";

const DIR = join(dirname(fileURLToPath(import.meta.url)), "..", "fixtures", "cite", "docx");
const read = (name: string): string => readFileSync(join(DIR, name), "utf8").replace(/\r\n/g, "\n");
const documentOf = (body: string): string =>
  `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${body}</w:body></w:document>`;

describe("docxText, against golden text", () => {
  const cases = readdirSync(DIR).filter((f) => f.endsWith(".xml")).map((f) => f.slice(0, -4));
  it.each(cases)("%s", (name) => {
    expect(docxText(docxOf(read(`${name}.xml`)))).toBe(read(`${name}.txt`));
  });

  it("reads a document another program wrote", () => {
    expect(docxText(readFileSync(join(DIR, "pandoc.docx")))).toBe(read("pandoc.txt"));
  });
});

describe("docxText, the package", () => {
  it("reads the part the package names, wherever it is", () => {
    const xml = documentOf("<w:p><w:r><w:t>here</w:t></w:r></w:p>");
    expect(docxText(docxOf(xml, { target: "/word/document2.xml" }))).toBe("here");
  });

  it("reads a stored entry", () => {
    expect(docxText(docxOf(documentOf("<w:p><w:r><w:t>here</w:t></w:r></w:p>"), { store: true }))).toBe("here");
  });

  it("reads past an archive comment", () => {
    const zip = docx(["here"]);
    const comment = Buffer.from("a comment");
    zip.writeUInt16LE(comment.length, zip.length - 2);
    expect(docxText(Buffer.concat([zip, comment]))).toBe("here");
  });

  it("reads a document with no text as no lines", () => {
    expect(docxText(docx([]))).toBe("");
  });

  it.each([
    ["not a zip", Buffer.from("plain text, renamed")],
    ["empty", Buffer.alloc(0)],
    ["a zip of something else", writeZip([{ name: "a.txt", data: Buffer.from("a") }])],
    ["truncated", docx(["here"]).subarray(0, 120)],
    ["broken XML", docxOf("<w:document><w:body>")],
    ["a document type declaration", docxOf(`<!DOCTYPE x [<!ENTITY a "b">]>${documentOf("")}`)],
  ])("refuses %s", (_name, bytes) => {
    expect(docxText(bytes)).toBeUndefined();
  });

  it("refuses a part that unpacks past the cap", () => {
    const bomb = docxOf(documentOf(`<w:p><w:r><w:t>${" ".repeat(65 * 1024 * 1024)}</w:t></w:r></w:p>`));
    expect(bomb.length).toBeLessThan(1024 * 1024);
    expect(docxText(bomb)).toBeUndefined();
  });
});
