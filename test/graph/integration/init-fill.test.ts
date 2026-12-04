import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..", "..", "..");
const cli = join(root, "dist", "cli.js");

function run(args: string[], cwd: string): { stdout: string; status: number } {
  try {
    const stdout = execFileSync(process.execPath, [cli, "graph", ...args], {
      encoding: "utf8",
      cwd,
    });
    return { stdout, status: 0 };
  } catch (e) {
    const err = e as { stdout?: string; status?: number };
    return { stdout: err.stdout ?? "", status: err.status ?? -1 };
  }
}

describe("manni graph init", () => {
  it("scaffolds a valid config and refuses to overwrite", () => {
    const dir = mkdtempSync(join(tmpdir(), "manni-graph-init-"));
    const first = run(["init"], dir);
    expect(first.status).toBe(0);
    expect(existsSync(join(dir, "manni.config.yaml"))).toBe(true);
    // baseIri is the family's (proposal 0128): a commented top-level line,
    // before the section rather than inside it.
    expect(readFileSync(join(dir, "manni.config.yaml"), "utf8")).toMatch(
      /^# baseIri: https:\/\/example\.com\/graph\/\n\ngraph:\n/m,
    );
    // The comment names the shapes file `check` falls back to.
    expect(readFileSync(join(dir, "manni.config.yaml"), "utf8")).toContain(
      "# the shapes contract bundled with manni (shapes/graph/shapes-1.4.0.ttl).",
    );

    // scaffolded config parses: build against it (with a doc present)
    writeFileSync(join(dir, "docs.md"), "# Hi\n");
    const build = run(["build", "docs.md", "--out", join(dir, "g.ttl")], dir);
    expect(build.status).toBe(0);

    const second = run(["init"], dir);
    expect(second.status).toBe(2);
  });

  it("adds its section to a sibling's family file without touching the rest", () => {
    // The family file is shared: a repository that already configured another
    // tool gets a `graph:` key appended, and the sibling's bytes come out as they
    // went in — comments included.
    const dir = mkdtempSync(join(tmpdir(), "manni-graph-init-sibling-"));
    // A valid meta section: graph build reads it for the schema set its output
    // marks come from (proposal 0074), so a broken one fails the build as it
    // fails `manni meta validate`.
    const sibling = "# The metadata tool's settings.\nmeta:\n  strict: true\n";
    writeFileSync(join(dir, "manni.config.yaml"), sibling);

    const r = run(["init"], dir);
    expect(r.status).toBe(0);
    const text = readFileSync(join(dir, "manni.config.yaml"), "utf8");
    expect(text.startsWith(sibling)).toBe(true);
    expect(text).toMatch(/\n# baseIri: https:\/\/example\.com\/graph\/\n\ngraph:\n/);

    // And the appended section is what the tool then reads.
    writeFileSync(join(dir, "docs.md"), "# Hi\n");
    expect(run(["build", "docs.md", "--out", join(dir, "g.ttl")], dir).status).toBe(0);
  });
});

describe("manni graph init beside a baseIri the file already sets", () => {
  it("adds the section alone, with no second baseIri line", () => {
    const dir = mkdtempSync(join(tmpdir(), "manni-graph-init-base-"));
    const family = "baseIri: https://docs.example.com/id/\n";
    writeFileSync(join(dir, "manni.config.yaml"), family);

    expect(run(["init"], dir).status).toBe(0);
    const text = readFileSync(join(dir, "manni.config.yaml"), "utf8");
    expect(text.startsWith(`${family}\ngraph:\n`)).toBe(true);
    expect(text.match(/baseIri:/g)).toHaveLength(1);
  });
});

describe("manni graph fill --provider mock (CLI smoke)", () => {
  it("runs offline end-to-end without writing anything", () => {
    const dir = mkdtempSync(join(tmpdir(), "manni-graph-fillcli-"));
    writeFileSync(
      join(dir, "manni.config.yaml"),
      'collections:\n  - name: c\n    paths: ["*.md"]\ngraph:\n',
    );
    const doc = "---\ntitle: T\n---\n\n# T\n";
    writeFileSync(join(dir, "a.md"), doc);
    const { stdout, status } = run(
      ["fill", "--dry-run", "--provider", "mock", "--no-cache"],
      dir,
    );
    expect(status).toBe(0);
    // No cost line at all. The dollar total went with the cap graph ADR 01027
    // found unenforceable, and nothing replaced it in the per-run summary: a
    // turn budget reports itself on the pages it skipped.
    expect(stdout).not.toContain("LLM cost");
    expect(stdout).not.toContain("$0.0000");
    expect(readFileSync(join(dir, "a.md"), "utf8")).toBe(doc);
  });

  it("stops at --max-turns and says which page the budget skipped", () => {
    const dir = mkdtempSync(join(tmpdir(), "manni-graph-fillturns-"));
    writeFileSync(
      join(dir, "manni.config.yaml"),
      'collections:\n  - name: c\n    paths: ["*.md"]\ngraph:\n',
    );
    writeFileSync(join(dir, "a.md"), "---\ntitle: A\n---\n\n# A\n");
    writeFileSync(join(dir, "b.md"), "---\ntitle: B\n---\n\n# B\n");
    const { stdout, status } = run(
      [
        "fill",
        "--dry-run",
        "--provider",
        "mock",
        "--no-cache",
        "--max-turns",
        "1",
      ],
      dir,
    );
    expect(status).toBe(0);
    expect(stdout).toContain("(turn budget)");
    expect(stdout).toContain("--max-turns reached (1)");
  });

  it("accepts --confidence and still exits 0", () => {
    const dir = mkdtempSync(join(tmpdir(), "manni-graph-fillconf-"));
    writeFileSync(
      join(dir, "manni.config.yaml"),
      'collections:\n  - name: c\n    paths: ["*.md"]\ngraph:\n',
    );
    writeFileSync(join(dir, "a.md"), "---\ntitle: T\n---\n\n# T\n");
    const { status } = run(
      [
        "fill",
        "--dry-run",
        "--provider",
        "mock",
        "--no-cache",
        "--confidence",
        "0.9",
      ],
      dir,
    );
    expect(status).toBe(0);
  });

  it("--fields narrows what is proposed", () => {
    const dir = mkdtempSync(join(tmpdir(), "manni-graph-fillfields-"));
    writeFileSync(
      join(dir, "manni.config.yaml"),
      'collections:\n  - name: c\n    paths: ["*.md"]\ngraph:\n  fill:\n    fields: [label]\n',
    );
    writeFileSync(join(dir, "a.md"), "---\ntitle: T\n---\n\n# T\n");
    const { status } = run(
      [
        "fill",
        "--dry-run",
        "--provider",
        "mock",
        "--no-cache",
        "--fields",
        "label,concepts",
      ],
      dir,
    );
    expect(status).toBe(0);
  });
});
