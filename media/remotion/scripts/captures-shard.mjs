// Turn the real captures in media/capture-shard/ into JSON the composition imports.
// Nothing here edits output: bytes in, bytes out (CRLF normalised to LF only).
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const capture = join(here, "..", "..", "capture-shard");
const read = (name) => readFileSync(join(capture, name), "utf8").replace(/\r\n/g, "\n");
const runs = ["all", "shard1", "shard2", "shard4", "bad"];

const out = {
  "ls docs/": read("ls-docs.txt"),
  ...Object.fromEntries(runs.map((r) => [r, read(`${r}.ans`)])),
  exits: Object.fromEntries(runs.map((r) => [r, read(`${r}.exit`).trim()])),
};

mkdirSync(join(here, "..", "src", "shard"), { recursive: true });
writeFileSync(join(here, "..", "src", "shard", "captures.json"), `${JSON.stringify(out, null, 2)}\n`);
console.log("wrote src/shard/captures.json", Object.keys(out));
