import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import {
  applyGraphFields,
  existingGraphFields,
} from "../../../src/graph/core/frontmatter-edit.js";

const BODY = "\n# Title\n\nBody text stays untouched.\n";

describe("applyGraphFields", () => {
  it("adds a graph map to existing frontmatter, preserving body byte-for-byte", () => {
    const content = `---\ntitle: T\ntags: [x] # keep me\n---${BODY}`;
    const result = applyGraphFields(content, "a.md", {
      label: "Config",
      concepts: ["reference"],
    });
    expect(result.applied.sort()).toEqual(["concepts", "label"]);
    expect(result.content.endsWith(BODY)).toBe(true);
    expect(result.content).toContain("# keep me"); // YAML comment survives
    expect(result.content).toContain("label: Config");
    // The page writes `[x]`, so a new list comes back unpadded to match.
    expect(result.content).toContain("concepts: [reference]");
  });

  it("leaves the keys it does not touch exactly as written", () => {
    const description =
      "A plain description well past eighty characters, which a default line width would fold over two lines.";
    const content = `---\ntitle: T\ndescription: ${description}\nconcepts: [Upload, Quota] # mine\n---${BODY}`;
    const result = applyGraphFields(content, "a.md", { label: "Config" });
    const lines = result.content.split("\n");
    expect(lines).toContain(`description: ${description}`);
    expect(lines).toContain("concepts: [Upload, Quota] # mine");
  });

  it("writes new flow lists in the padding the page already uses", () => {
    const content = `---\ntags: [x]\n---${BODY}`;
    const result = applyGraphFields(content, "a.md", { concepts: ["reference"] });
    expect(result.content).toContain("tags: [x]");
    expect(result.content).toContain("concepts: [reference]");
  });

  it("keeps padding for new flow lists on a page that pads its own", () => {
    const content = `---\ntags: [ x ]\n---${BODY}`;
    const result = applyGraphFields(content, "a.md", { concepts: ["reference"] });
    expect(result.content).toContain("tags: [ x ]");
    expect(result.content).toContain("concepts: [ reference ]");
  });

  it("keeps the padded default on a page with no flow collection of its own", () => {
    const content = `---\ntitle: T\ntags:\n  - x\n---${BODY}`;
    const result = applyGraphFields(content, "a.md", { concepts: ["reference"] });
    expect(result.content).toContain("tags:\n  - x");
    expect(result.content).toContain("concepts: [ reference ]");
  });

  it("creates a frontmatter block when the file has none", () => {
    const content = "# No frontmatter\n";
    const result = applyGraphFields(content, "a.md", { label: "Topic" });
    expect(result.content.startsWith("---\n")).toBe(true);
    expect(result.content).toContain("graph:");
    expect(result.content).toContain("label: Topic");
    expect(result.content.endsWith("# No frontmatter\n")).toBe(true);
  });

  it("nests a dotted field when the file has no frontmatter at all", () => {
    // The no-frontmatter branch builds the whole `graph` map from scratch, and a
    // dotted section path has to nest inside it rather than land as a key
    // literally named `sections.install.type` (ADR 01032). Every fixture in
    // fill-sections.test.ts starts from a page that already has a block, so
    // this branch had no coverage.
    const content = "# No frontmatter\n";
    const result = applyGraphFields(content, "a.md", {
      "sections.install.type": "task",
    });
    expect(result.applied).toEqual(["sections.install.type"]);
    expect(result.content).toContain("sections:");
    expect(result.content).toContain("install:");
    expect(result.content).toContain("type: task");
    expect(result.content).not.toContain("sections.install.type");
  });

  it("leaves a non-map where a section path needs one, and reports it", () => {
    // A human wrote `graph.sections: none`. Writing through it would destroy their
    // value to make room for a shape we cannot infer they wanted, so the field
    // is skipped rather than applied — the `missingParent` guard.
    const content = `---\ntitle: T\ngraph:\n  sections: none\n---${BODY}`;
    const result = applyGraphFields(content, "a.md", {
      "sections.install.type": "task",
    });
    expect(result.applied).toEqual([]);
    expect(result.skipped).toEqual(["sections.install.type"]);
    expect(result.content).toContain("sections: none");
  });

  it("refuses a graph key that is not a map, by name", () => {
    const content = `---\ntitle: T\ngraph: not-a-map\n---${BODY}`;
    expect(() => applyGraphFields(content, "a.md", { label: "X" })).toThrow(
      'a.md: frontmatter key "graph" is not a map',
    );
  });

  it("preserves human-set fields unless forced", () => {
    const content = `---\ngraph:\n  label: Human Choice\n---${BODY}`;
    const soft = applyGraphFields(content, "a.md", { label: "Model Choice" });
    expect(soft.applied).toEqual([]);
    expect(soft.skipped).toEqual(["label"]);
    expect(soft.content).toBe(content); // untouched

    const forced = applyGraphFields(
      content,
      "a.md",
      { label: "Model Choice" },
      { force: true },
    );
    expect(forced.applied).toEqual(["label"]);
    expect(forced.content).toContain("label: Model Choice");
  });

  it("keeps CRLF line endings", () => {
    const content = "---\r\ntitle: Win\r\n---\r\n\r\n# H\r\n";
    const result = applyGraphFields(content, "a.md", { label: "Topic" });
    expect(result.content).toContain("\r\n");
    expect(result.content).not.toMatch(/(?<!\r)\n.*label/);
    expect(result.content.endsWith("# H\r\n")).toBe(true);
  });

  it("drops empty and null values", () => {
    const content = `---\ntitle: T\n---${BODY}`;
    const result = applyGraphFields(content, "a.md", {
      label: "X",
      "alt-labels": [],
      "related-concepts": null,
    });
    expect(result.applied).toEqual(["label"]);
    expect(result.content).not.toContain("alt-labels");
  });

  /**
   * `options.page` writes beside the `graph` map rather than inside it, so a fill
   * is still one parse and one serialization (proposal 0046's
   * `meta-provenance` is the one caller).
   */
  describe("options.page", () => {
    const RECORD = [{ "generated-by": "m1", fields: ["/graph/label"] }];

    it("writes a top-level key beside graph, keeping the body byte-for-byte", () => {
      const content = `---\ntitle: T\n---${BODY}`;
      const result = applyGraphFields(
        content,
        "a.md",
        { label: "X" },
        { page: { "meta-provenance": RECORD } },
      );
      expect(result.applied).toEqual(["label"]); // page keys are not fields
      const data = parse(result.content.slice(4, result.content.indexOf("\n---", 4))) as Record<string, unknown>;
      expect(data["meta-provenance"]).toEqual(RECORD);
      expect(data["graph"]).toEqual({ label: "X" });
      expect(result.content.endsWith(BODY)).toBe(true);
    });

    it("always overwrites, because the caller computes the value whole", () => {
      const content = `---\nmeta-provenance:\n  - generated-by: old\n    fields: [/graph/label]\n---${BODY}`;
      const result = applyGraphFields(
        content,
        "a.md",
        { label: "X" },
        { page: { "meta-provenance": RECORD } },
      );
      expect(result.content).toContain("m1");
      expect(result.content).not.toContain("old");
    });

    it("writes even when no graph field does, and mints no empty graph map", () => {
      const content = `---\ntitle: T\n---${BODY}`;
      const result = applyGraphFields(
        content,
        "a.md",
        {},
        { page: { "meta-provenance": RECORD } },
      );
      expect(result.applied).toEqual([]);
      expect(result.content).toContain("generated-by: m1");
      expect(result.content).not.toContain("graph:");
    });

    // Line pins count from the first line after the block, and some of them live
    // in a manifest this writer never sees. So the text must not move.
    it.each(["# Title\n\nBody.\n", "\n# Title\n", "# Title\r\n\r\nBody.\r\n"])(
      "puts a new block straight above the text: %j",
      (content) => {
        const eol = content.includes("\r\n") ? "\r\n" : "\n";
        const result = applyGraphFields(content, "a.md", { label: "X" });
        expect(result.content).toBe(["---", "graph:", "  label: X", "---", content].join(eol));
      },
    );

    it("keeps a byte-order mark at the start of the file, ahead of a new block", () => {
      const bom = String.fromCharCode(0xfeff);
      const result = applyGraphFields(`${bom}# Title\n`, "a.md", { label: "X" });
      expect(result.content).toBe(`${bom}---\ngraph:\n  label: X\n---\n# Title\n`);
    });

    it("takes a new block's line ending from the first one in the file, not a stray CRLF", () => {
      const content = "# Title\n\n```\npasted\r\n```\n";
      const result = applyGraphFields(content, "a.md", { label: "X" });
      expect(result.content).toBe(`---\ngraph:\n  label: X\n---\n${content}`);
    });

    it("creates a block carrying both keys when the file has no frontmatter", () => {
      const result = applyGraphFields(
        "# Title\n\nBody.\n",
        "a.md",
        { label: "X" },
        { page: { "meta-provenance": RECORD } },
      );
      const data = parse(result.content.slice(4, result.content.indexOf("\n---", 4))) as Record<string, unknown>;
      expect(data["meta-provenance"]).toEqual(RECORD);
      expect(data["graph"]).toEqual({ label: "X" });
      expect(result.content.endsWith("# Title\n\nBody.\n")).toBe(true);
    });

    it("carries CRLF through to the new top-level key", () => {
      const content = "---\r\ntitle: T\r\n---\r\n\r\n# T\r\n";
      const result = applyGraphFields(
        content,
        "a.md",
        { label: "X" },
        { page: { "meta-provenance": RECORD } },
      );
      expect(result.content).toContain("\r\n");
      expect(/(?<!\r)\n/.test(result.content)).toBe(false);
    });
  });
});

describe("existingGraphFields", () => {
  it("lists fields present on the graph map", () => {
    const content = `---\ngraph:\n  label: X\n  concepts: [a]\n---\n`;
    expect(existingGraphFields(content).sort()).toEqual(["concepts", "label"]);
  });

  it("returns [] without frontmatter or graph key", () => {
    expect(existingGraphFields("# nothing\n")).toEqual([]);
    expect(existingGraphFields("---\ntitle: T\n---\n")).toEqual([]);
  });
});
