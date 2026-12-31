/**
 * A reader's command for the tests: `node read.mjs <input>`. An `.odt` path
 * prints its paragraphs, as `pandoc --to plain --wrap=none` would, blank lines
 * between them. Anything else is a page id, read from `pages/<id>.txt` in the
 * directory the command runs in.
 */
import { existsSync, readFileSync } from "node:fs";
import { inflateRawSync } from "node:zlib";

const input = process.argv[2];

function contentXml(zip) {
  let at = zip.readUInt32LE(zip.lastIndexOf("PK\x05\x06", undefined, "latin1") + 16);
  while (zip.readUInt32LE(at) === 0x02014b50) {
    const name = zip.toString("utf8", at + 46, at + 46 + zip.readUInt16LE(at + 28));
    const local = zip.readUInt32LE(at + 42);
    const start = local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    const data = zip.subarray(start, start + zip.readUInt32LE(at + 20));
    if (name === "content.xml") return (zip.readUInt16LE(at + 10) === 0 ? data : inflateRawSync(data)).toString("utf8");
    at += 46 + zip.readUInt16LE(at + 28) + zip.readUInt16LE(at + 30) + zip.readUInt16LE(at + 32);
  }
  throw new Error("no content.xml");
}

if (/\.odt$/i.test(input)) {
  const paragraphs = contentXml(readFileSync(input)).match(/<text:p[^>]*>.*?<\/text:p>/g) ?? [];
  process.stdout.write(`${paragraphs.map((p) => p.replace(/<[^>]+>/g, "")).join("\r\n\r\n")}\n`);
} else {
  const page = `pages/${input}.txt`;
  if (!existsSync(page)) {
    process.stderr.write(`no page ${input}\n`);
    process.exit(3);
  }
  process.stdout.write(readFileSync(page));
}
