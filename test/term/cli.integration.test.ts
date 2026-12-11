/**
 * `manni term …` against the built `dist/cli.js`: the grammar, the ladder rungs
 * that do not need a large docset, and every usage error in proposal 0052's
 * table that a fixture can reach, with its exact stderr line and exit code.
 *
 * Every run works in a throwaway copy of `test/fixtures/term/cli`, because
 * `write` and `--baseline` write into it.
 */
import { execSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { writeFormats } from "../../src/term/commands/write.js";
import { TERM_RULES } from "../../src/term/types.js";

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, "..", "..");
const manni = resolve(root, "dist", "cli.js");
const FIXTURES = resolve(root, "test", "fixtures", "term", "cli");

const valeOnPath = spawnSync("vale", ["--version"], { encoding: "utf8" }).status === 0;

interface Run {
  stdout: string;
  stderr: string;
  status: number;
}

let work: string;

function term(
  args: string[],
  opts: { cwd?: string; input?: string; env?: Record<string, string> } = {},
): Run {
  const r = spawnSync(process.execPath, [manni, "term", ...args], {
    cwd: opts.cwd ?? join(work, "clean"),
    encoding: "utf8",
    input: opts.input,
    env: { ...process.env, NO_COLOR: "1", ...(opts.env ?? {}) },
  });
  return { stdout: r.stdout, stderr: r.stderr, status: r.status ?? 1 };
}

beforeAll(() => {
  if (!existsSync(manni)) execSync("npm run build", { cwd: root, stdio: "ignore" });
}, 180000);

beforeEach(() => {
  work = mkdtempSync(join(tmpdir(), "manni-term-cli-"));
  cpSync(FIXTURES, work, { recursive: true });
});

afterEach(() => {
  rmSync(work, { recursive: true, force: true });
});

describe("manni term (grammar)", () => {
  it("lists the seven verbs", () => {
    const r = term(["--help"]);
    expect(r.status).toBe(0);
    expect(r.stdout).toMatch(/^Usage: manni term /m);
    for (const verb of ["list", "get", "check", "lint", "write", "fill", "formats"]) {
      expect(r.stdout).toMatch(new RegExp(`^\\s+${verb}\\b`, "m"));
    }
  });

  it("has no default subcommand", () => {
    const r = term([]);
    expect(r.status).toBe(2);
    expect(r.stderr).toMatch(/^Usage: manni term \[options\] \[command\]/m);
  });

  it("shows each verb's usage line and the shared flags", () => {
    for (const verb of ["list", "check", "lint", "write", "fill"]) {
      const help = term([verb, "--help"]).stdout;
      expect(help).toMatch(new RegExp(`^Usage: manni term ${verb} \\[options\\] \\[paths\\.\\.\\.\\]$`, "m"));
      for (const flag of [
        "--as <format>",
        "--ext <list>",
        "--exclude <glob>",
        "--collection <name>",
        "--allow-empty",
        "--no-gitignore",
        "-c, --config <path>",
        "--no-color",
      ]) {
        expect(help).toContain(flag);
      }
    }
    expect(term(["get", "--help"]).stdout).toMatch(/^Usage: manni term get \[options\] <term> \[paths\.\.\.\]$/m);
    expect(term(["formats", "--help"]).stdout).toMatch(/^Usage: manni term formats \[options\]$/m);
    expect(term(["check", "--help"]).stdout).toContain("--baseline");
    const write = term(["write", "--help"]).stdout;
    for (const flag of ["-o, --out <path>", "--check", "--dry-run", "--sort <order>", "--project-subset <name>"]) {
      expect(write).toContain(flag);
    }
  });
});

describe("manni term (flags shared with meta and cite)", () => {
  it("--ext keeps only the named extensions in a walk", () => {
    writeFileSync(
      join(work, "clean", "docs", "terms", "bifocal.html"),
      '<html><head><meta name="type" content="term"><meta name="label" content="bifocal"><meta name="definition" content="Two powers."></head></html>',
    );
    expect(term(["list", "docs"]).stdout).toContain("bifocal");
    const r = term(["list", "docs", "--ext", "md"]);
    expect(r.status).toBe(0);
    expect(r.stdout).not.toContain("bifocal");
  });

  it("--allow-empty turns an empty set into success", () => {
    mkdirSync(join(work, "empty"));
    writeFileSync(join(work, "empty", "page.md"), "---\ntitle: Page\n---\n");
    expect(term(["check", "page.md"], { cwd: join(work, "empty") }).status).toBe(2);
    expect(term(["check", "page.md", "--allow-empty"], { cwd: join(work, "empty") }).status).toBe(0);
  });

  it("--allow-empty also turns a missing path into success, and its help says so", () => {
    mkdirSync(join(work, "missing"));
    const cwd = join(work, "missing");
    const refused = term(["check", "nope.md"], { cwd });
    expect(refused.status).toBe(2);
    expect(refused.stderr).toContain('File not found: "nope.md".');
    expect(term(["check", "nope.md", "--allow-empty"], { cwd }).status).toBe(0);
    const help = term(["check", "--help"]).stdout.replace(/\s+/g, " ");
    expect(help).toContain("--allow-empty treat a missing path, no matched files or no terms as success");
  });
});

describe("manni term (the ladder)", () => {
  it("1. checks a clean set, exit 0", () => {
    const r = term(["check"]);
    expect(r.stdout).toBe("✓ 2 terms, 2 references, no findings\n");
    expect(r.status).toBe(0);
  });

  it("2. lists the set", () => {
    const r = term(["list"]);
    expect(r.stdout).toBe(
      ["corrective-lens    corrective lens", "progressive-lens   progressive lens   PAL, graduated lens", "2 terms", ""].join("\n"),
    );
    expect(r.status).toBe(0);
  });

  it("3. shows one term", () => {
    const r = term(["get", "progressive-lens"]);
    expect(r.stdout.split("\n")[0]).toBe("progressive lens                        docs/terms/progressive-lens.md:1");
    expect(r.stdout).toContain("  hidden-labels  no-line bifocal\n");
    expect(r.status).toBe(0);
  });

  it("3. shows one term by its alt-label", () => {
    const r = term(["get", "PAL"]);
    expect(r.stdout.split("\n")[0]).toBe("progressive lens                        docs/terms/progressive-lens.md:1");
    expect(r.status).toBe(0);
  });

  it("4. fails on an undefined term, exit 1, and warns on an alt-label", () => {
    const r = term(["check"], { cwd: join(work, "failing") });
    expect(r.stdout).toBe(
      [
        "docs/guides/fitting.md:3",
        '  warning manni:term/alt-label-reference  concepts: "PAL" is an alt-label of "progressive lens", so name the label.',
        `${" ".repeat(41)}manni:term alt-label-reference: A page's concepts: names an entry by one of its alt-labels.`,
        `${" ".repeat(41)}Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#alt-label-reference`,
        '  error  manni:term/undefined-term       concepts: "trifocal" names no entry.',
        `${" ".repeat(41)}Correct the value, or run manni term fill to add the term.`,
        `${" ".repeat(41)}manni:term undefined-term: A page's concepts: names no entry, by label, id or alt-label.`,
        `${" ".repeat(41)}Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#undefined-term`,
        "",
        "1 error, 1 warning in 2 terms",
        "",
      ].join("\n"),
    );
    expect(r.status).toBe(1);
  });

  it("suggests the label a misspelled concept meant, exit 1", () => {
    const r = term(["check"], { cwd: resolve(root, "test", "fixtures", "term", "did-you-mean") });
    expect(r.stdout).toContain(
      [
        '  error  manni:term/undefined-term       concepts: "progresive lens" names no entry.',
        `${" ".repeat(41)}Did you mean "progressive lens"? Correct the value, or run manni term fill to add the term.`,
      ].join("\n"),
    );
    expect(r.status).toBe(1);
  });

  it("5. checks the hierarchy a page's graph: block adds to the termbase (proposal 0086)", () => {
    const r = term(["check"], { cwd: resolve(root, "test", "fixtures", "term", "concept-scheme") });
    expect(r.stdout).toBe(
      [
        "docs/glossary/pluggable-auth-layer.md:1",
        "  notice manni:term/orphan-term                 no broader, narrower or related term, so place it in the hierarchy.",
        `${" ".repeat(48)}manni:term orphan-term: An entry has no broader, narrower or related term, in a termbase that has a hierarchy.`,
        `${" ".repeat(48)}Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#orphan-term`,
        "docs/guides/retrying.md:6",
        "  error  manni:term/broader-cycle               broader: Resilience > Retry > Resilience.",
        `${" ".repeat(48)}Remove the broader value that closes the loop.`,
        `${" ".repeat(48)}manni:term broader-cycle: A chain of broader returns to where it started, across the terms and every page's graph: block.`,
        `${" ".repeat(48)}Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#broader-cycle`,
        '  notice manni:term/hierarchy-outside-termbase  graph: broader "Retry" on "Resilience" is not on its term page (docs/glossary/resilience.md), so add it there.',
        `${" ".repeat(48)}manni:term hierarchy-outside-termbase: A page's graph: block gives a term a broader, narrower or related-concepts value that the term's own entry does not list.`,
        `${" ".repeat(48)}Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#hierarchy-outside-termbase`,
        "docs/guides/retrying.md:7",
        '  notice manni:term/hierarchy-outside-termbase  graph: related-concepts "Networking" on "Resilience" is not on its term page (docs/glossary/resilience.md), so add it there.',
        `${" ".repeat(48)}manni:term hierarchy-outside-termbase: A page's graph: block gives a term a broader, narrower or related-concepts value that the term's own entry does not list.`,
        `${" ".repeat(48)}Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#hierarchy-outside-termbase`,
        "docs/guides/retrying.md:8",
        '  warning manni:term/alt-label-reference         graph.concepts: "PAL" is an alt-label of "Pluggable auth layer", so name the label.',
        `${" ".repeat(48)}manni:term alt-label-reference: A page's concepts: names an entry by one of its alt-labels.`,
        `${" ".repeat(48)}Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#alt-label-reference`,
        "",
        "1 error, 1 warning, 3 notices in 3 terms",
        "",
      ].join("\n"),
    );
    expect(r.status).toBe(1);
  });

  it("breaks every check rule on the rules fixture, and SARIF describes each one", () => {
    const cwd = resolve(root, "test", "fixtures", "term", "rules");
    const r = term(["check", "-f", "json"], { cwd });
    expect(r.status).toBe(1);
    const json = JSON.parse(r.stdout) as { findings: { rule: string }[] };
    expect(new Set(json.findings.map((f) => f.rule))).toEqual(new Set(TERM_RULES));
    const sarif = JSON.parse(term(["check", "-f", "sarif"], { cwd }).stdout) as {
      runs: { tool: { driver: { rules: { id: string; helpUri?: string }[] } } }[];
    };
    expect(sarif.runs[0]?.tool.driver.rules.map((rule) => rule.helpUri).sort()).toEqual(
      TERM_RULES.map((rule) => `https://hawkeyexl.github.io/manni/term/reference/rules/#${rule}`).sort(),
    );
  });

  it("6. annotates the diff in CI, and says nothing when clean", () => {
    const r = term(["check", "-f", "github"], { cwd: join(work, "failing") });
    expect(r.stdout).toBe(
      [
        '::warning file=docs/guides/fitting.md,line=3,title=manni%3Aterm/alt-label-reference::concepts: "PAL" is an alt-label of "progressive lens", so name the label.%0Amanni:term alt-label-reference: A page\'s concepts: names an entry by one of its alt-labels.%0AGuide: https://hawkeyexl.github.io/manni/term/reference/rules/#alt-label-reference',
        '::error file=docs/guides/fitting.md,line=3,title=manni%3Aterm/undefined-term::concepts: "trifocal" names no entry. Correct the value, or run manni term fill to add the term.%0Amanni:term undefined-term: A page\'s concepts: names no entry, by label, id or alt-label.%0AGuide: https://hawkeyexl.github.io/manni/term/reference/rules/#undefined-term',
        "",
      ].join("\n"),
    );
    expect(r.status).toBe(1);
    const clean = term(["check", "-f", "github"]);
    expect(clean.stdout).toBe("");
    expect(clean.status).toBe(0);
  });

  it("check renders json, sarif and junit", () => {
    const cwd = join(work, "failing");
    const json = JSON.parse(term(["check", "-f", "json"], { cwd }).stdout) as {
      summary: { errors: number; warnings: number };
      findings: Record<string, unknown>[];
    };
    expect(json.summary).toMatchObject({ errors: 1, warnings: 1 });
    // Each finding carries its rule's guidance. Its baseline key is never printed.
    const undefinedTerm = json.findings.find((f) => f["rule"] === "undefined-term");
    expect(undefinedTerm).toMatchObject({
      message: 'concepts: "trifocal" names no entry. Correct the value, or run manni term fill to add the term.',
      guidance: {
        id: "manni:term",
        rule: "undefined-term",
        description: "A page's concepts: names no entry, by label, id or alt-label.",
        guide: "https://hawkeyexl.github.io/manni/term/reference/rules/#undefined-term",
      },
    });
    for (const finding of json.findings) expect(finding).not.toHaveProperty("key");
    const sarif = JSON.parse(term(["check", "-f", "sarif"], { cwd }).stdout) as {
      runs: {
        tool: { driver: { rules: { id: string; shortDescription: { text: string }; helpUri?: string }[] } };
        results: { ruleId: string; message: { text: string } }[];
      }[];
    };
    expect(sarif.runs[0]?.results.map((r) => [r.ruleId, r.message.text])).toEqual([
      [
        "manni:term/alt-label-reference",
        [
          'concepts: "PAL" is an alt-label of "progressive lens", so name the label.',
          "manni:term alt-label-reference: A page's concepts: names an entry by one of its alt-labels.",
          "Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#alt-label-reference",
        ].join("\n"),
      ],
      [
        "manni:term/undefined-term",
        [
          'concepts: "trifocal" names no entry. Correct the value, or run manni term fill to add the term.',
          "manni:term undefined-term: A page's concepts: names no entry, by label, id or alt-label.",
          "Guide: https://hawkeyexl.github.io/manni/term/reference/rules/#undefined-term",
        ].join("\n"),
      ],
    ]);
    expect(sarif.runs[0]?.tool.driver.rules.map((r) => r.helpUri).sort()).toEqual([
      "https://hawkeyexl.github.io/manni/term/reference/rules/#alt-label-reference",
      "https://hawkeyexl.github.io/manni/term/reference/rules/#undefined-term",
    ]);
    const raw = JSON.parse(term(["check", "-f", "sarif"], { cwd }).stdout) as {
      runs: { results: { properties?: { guidance?: { rule: string } } }[] }[];
    };
    expect(raw.runs[0]?.results.map((r) => r.properties?.guidance?.rule)).toEqual([
      "alt-label-reference",
      "undefined-term",
    ]);
    const junit = term(["check", "-f", "junit"], { cwd }).stdout;
    expect(junit).toContain('classname="manni.term"');
    expect(junit).toContain(
      'message="concepts: &quot;trifocal&quot; names no entry. Correct the value, or run manni term fill to add the term. (line 3)"',
    );
  });

  it("7. ramps in with --baseline", () => {
    const cwd = join(work, "failing");
    const r = term(["check", "--baseline"], { cwd });
    expect(r.stdout).toBe("✓ 2 findings recorded in .manni-term-baseline.json\n");
    expect(r.status).toBe(0);
    const again = term(["check", "--baseline"], { cwd });
    expect(again.stdout).toBe("✓ 2 terms, 4 references, no findings, 2 baselined\n");
    expect(again.status).toBe(0);
  });

  it("9. renders json to a file", () => {
    const r = term(["write", "-f", "json", "-o", "build/terms.json"]);
    expect(r.stdout).toBe("Wrote 2 terms to build/terms.json\n");
    expect(r.status).toBe(0);
    const written = JSON.parse(readFileSync(join(work, "clean", "build", "terms.json"), "utf8")) as { terms: unknown[] };
    expect(written.terms).toHaveLength(2);
  });

  it("10-11. writes a Vale style to -o, and --check keeps it in step", () => {
    const cwd = join(work, "clean");
    const r = term(["write", "-f", "vale", "-o", "styles/"]);
    expect(r.stdout).toBe(
      ["Wrote 2 terms to styles/Terms", "  Lowercase.yml   3 labels", "  Deprecated.yml  1 swap", "  PAL.yml         1 acronym", ""].join("\n"),
    );
    expect(r.status).toBe(0);

    const clean = term(["write", "-f", "vale", "-o", "styles/", "--check"]);
    expect(clean.stdout).toBe("styles/Terms is up to date\n");
    expect(clean.status).toBe(0);

    const page = join(cwd, "docs", "terms", "corrective-lens.md");
    writeFileSync(page, readFileSync(page, "utf8").replace("label: corrective lens", "label: corrective lens\nhidden-labels: [spectacle lens]"));
    const drift = term(["write", "-f", "vale", "-o", "styles/", "--check"]);
    expect(drift.stdout).toBe("styles/Terms/Deprecated.yml would change\n");
    expect(drift.status).toBe(1);
  });

  it("refuses --sort without -f, and an unknown order, with exit 2", () => {
    const bare = term(["write", "--sort", "label"]);
    expect(bare.stderr).toBe("manni: --sort needs -f <format>.\n");
    expect(bare.status).toBe(2);
    const unknown = term(["write", "-f", "json", "-o", "x.json", "--sort", "alpha"]);
    expect(unknown.stderr).toBe('manni: unknown sort "alpha". Expected label | file.\n');
    expect(unknown.status).toBe(2);
  });

  it("--project-subset filters a -f render, and refuses to run without -f", () => {
    const cwd = join(work, "project-subset");
    const ok = term(["write", ".", "-f", "json", "-o", "build/terms.json", "--project-subset", "api-docs"], { cwd });
    expect(ok.stderr).toBe("");
    expect(ok.status).toBe(0);
    const written = JSON.parse(readFileSync(join(cwd, "build", "terms.json"), "utf8")) as { terms: { id: string }[] };
    expect(written.terms.map((t) => t.id).sort()).toEqual(["api-key", "endpoint", "glossary"]);

    const bare = term(["write", ".", "--project-subset", "api-docs"], { cwd });
    expect(bare.stderr).toBe(
      "manni: --project-subset needs -f <format>. An in-place write would delete the entries it leaves out.\n",
    );
    expect(bare.status).toBe(2);
  });

  it("13. --dry-run writes nothing", () => {
    const r = term(["write", "-f", "json", "-o", "terms.json", "--dry-run", "--no-color"]);
    expect(r.stdout).toBe("terms.json would be created\n");
    expect(existsSync(join(work, "clean", "terms.json"))).toBe(false);
  });

  it("12. lists as csv", () => {
    const r = term(["list", "-f", "csv"]);
    expect(r.stdout.split("\n").slice(0, 3)).toEqual([
      "id,label,alt-labels,abstract,language",
      "corrective-lens,corrective lens,,,",
      "progressive-lens,progressive lens,PAL|graduated lens,Lenses that correct presbyopia without a visible line.,",
    ]);
  });

  it("14. lists what is read and written", () => {
    const r = term(["formats"]);
    expect(r.stdout).toMatch(/^markdown +page +read/m);
    expect(r.stdout).toMatch(/^vale +style +write$/m);
    expect(r.status).toBe(0);
    const json = JSON.parse(term(["formats", "-f", "json"]).stdout) as { formats: unknown[] };
    expect(json.formats.length).toBeGreaterThan(0);
  });

  it("lists a manifest named on the command line", () => {
    const cwd = join(work, "clean");
    writeFileSync(join(cwd, "terms.yaml"), "bifocal:\n  label: bifocal\n  definition: A lens with two powers.\n");
    const r = term(["list", "terms.yaml"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toBe(["bifocal   bifocal", "1 term", ""].join("\n"));
    expect(r.status).toBe(0);
  });

  it("checks a manifest named on the command line", () => {
    const cwd = join(work, "clean");
    writeFileSync(join(cwd, "terms.yaml"), "bifocal:\n  label: bifocal\n  definition: A lens with two powers.\n");
    writeFileSync(join(cwd, "bifocals.md"), "---\ntitle: Bifocals\nconcepts: [bifocal]\n---\n");
    const r = term(["check", "terms.yaml", "bifocals.md"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toBe("✓ 1 term, 1 reference, no findings\n");
    expect(r.status).toBe(0);
  });

  it("reads stdin alongside the named paths", () => {
    const r = term(["list", "-", "docs/terms/corrective-lens.md", "--as", "markdown"], {
      input: "---\ntype: term\nlabel: bifocal\ndefinition: Two powers.\n---\n",
    });
    expect(r.stdout).toContain("bifocal");
    expect(r.stdout).toContain("2 terms");
    expect(r.status).toBe(0);
  });

  it.skipIf(!valeOnPath)("5. lints definitions with a real Vale", () => {
    const cwd = join(work, "clean");
    mkdirSync(join(cwd, "styles", "House"), { recursive: true });
    writeFileSync(
      join(cwd, "styles", "House", "Lens.yml"),
      "extends: existence\nmessage: \"Avoid '%s'.\"\nlevel: error\ntokens:\n  - presbyopia\n",
    );
    writeFileSync(join(cwd, ".vale.ini"), "StylesPath = styles\n\n[*.md]\nBasedOnStyles = House\n");
    writeFileSync(join(cwd, "manni.config.yaml"), `${readFileSync(join(cwd, "manni.config.yaml"), "utf8")}tools:\n  vale:\n    config: .vale.ini\n`);
    const r = term(["lint"], { cwd });
    expect(r.stdout).toContain("manni:term/prose/House.Lens");
    expect(r.status).toBe(1);
  });
});

describe("manni term (TBX)", () => {
  const TBX = resolve(root, "test", "fixtures", "term", "readers", "tbx");

  function copyTbx(name: string, to: string): void {
    writeFileSync(to, readFileSync(join(TBX, name), "utf8"));
  }

  it("lists a named .tbx file, one term per language", () => {
    const cwd = join(work, "clean");
    copyTbx("tbx-basic-v2.tbx", join(cwd, "glossary.tbx"));
    const r = term(["list", "glossary.tbx"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toContain("Gleitsichtglas");
    expect(r.stdout).toContain("4 terms");
    expect(r.status).toBe(0);
  });

  it("walks .tbx files in a directory", () => {
    const cwd = join(work, "clean");
    mkdirSync(join(cwd, "tbx"));
    copyTbx("tbx-basic-v3.tbx", join(cwd, "tbx", "glossary.tbx"));
    const r = term(["list", "tbx"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toContain("bifocal");
    expect(r.stdout).toContain("3 terms");
    expect(r.status).toBe(0);
  });

  it("reads stdin with --as tbx", () => {
    const r = term(["list", "-", "--as", "tbx", "-f", "json"], { input: readFileSync(join(TBX, "linguist-v3.tbx"), "utf8") });
    expect(r.stderr).toBe("");
    expect(r.stdout).toContain('"保存"');
    expect(r.status).toBe(0);
  });

  it("leaves an unchanged .tbx byte-identical on an in-place write", () => {
    const cwd = join(work, "clean");
    copyTbx("microsoft-style.tbx", join(cwd, "glossary.tbx"));
    const before = readFileSync(join(cwd, "glossary.tbx"), "utf8");
    const r = term(["write", "glossary.tbx"], { cwd });
    expect(r.status).toBe(0);
    expect(readFileSync(join(cwd, "glossary.tbx"), "utf8")).toBe(before);
  });

  it("writes TBX v3 from a v2 file (rung 6)", () => {
    const cwd = join(work, "clean");
    copyTbx("tbx-basic-v2.tbx", join(cwd, "glossary.tbx"));
    const r = term(["write", "glossary.tbx", "-f", "tbx3", "-o", "build/glossary.tbx"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toBe("Wrote 4 terms to build/glossary.tbx\n");
    expect(r.status).toBe(0);
    const out = readFileSync(join(cwd, "build", "glossary.tbx"), "utf8");
    expect(out).toContain('<tbx type="TBX-Basic" style="dca" xml:lang="en" xmlns="urn:iso:std:iso:30042:ed-2">');
    expect(out).toContain("<p>A hand-written TBX-Basic sample.</p>");
  });

  it("names the header a page render leaves behind (rung 7)", () => {
    const cwd = join(work, "clean");
    copyTbx("tbx-basic-v2.tbx", join(cwd, "glossary.tbx"));
    const r = term(["write", "glossary.tbx", "-f", "markdown", "-o", "out/"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout.split("\n")).toContain("  dropped from a page: the header of glossary.tbx");
    expect(r.status).toBe(0);
  });

  it("joins pages on id and says where languages differ (rung 8)", () => {
    const cwd = join(work, "clean");
    for (const [lang, label, field] of [
      ["en", "progressive lens", "optics"],
      ["de", "Gleitsichtglas", "Optik"],
    ] as const) {
      mkdirSync(join(cwd, "pages", lang), { recursive: true });
      writeFileSync(
        join(cwd, "pages", lang, "pal.md"),
        `---\ntype: term\nid: pal\nlanguage: ${lang}\nlabel: ${label}\nconcept-entry:\n  subject-field: ${field}\n---\n`,
      );
    }
    for (const id of ["lens", "bifocal"]) {
      writeFileSync(join(cwd, "pages", "en", `${id}.md`), `---\ntype: term\nid: ${id}\nlanguage: en\nlabel: ${id}\nabstract: A lens.\n---\n`);
    }
    const r = term(["write", "pages", "-f", "tbx", "-o", "build/terms.tbx"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toBe(
      [
        "Wrote 4 terms to build/terms.tbx",
        "  dropped from tbx: abstract on 2 terms",
        "  kept the first language's value where languages differ: concept-entry.subject-field on 1 concept",
        "",
      ].join("\n"),
    );
    expect(r.status).toBe(0);
  });

  it("refuses a .tbx whose root is not TBX", () => {
    const cwd = join(work, "clean");
    copyTbx("not-tbx.tbx", join(cwd, "notes.tbx"));
    const r = term(["list", "notes.tbx"], { cwd });
    expect(r.stderr).toBe("manni: notes.tbx: is not TBX: its root element is <glossary>, not <martif> or <tbx>.\n");
    expect(r.status).toBe(2);
  });

  it("refuses a .tbx that does not parse", () => {
    const cwd = join(work, "clean");
    copyTbx("malformed.tbx", join(cwd, "broken.tbx"));
    const r = term(["list", "broken.tbx"], { cwd });
    expect(r.stderr).toMatch(/^manni: broken\.tbx: could not be read as tbx: /);
    expect(r.status).toBe(2);
  });
});

describe("manni term (SKOS)", () => {
  const SKOS = resolve(root, "test", "fixtures", "term", "skos");

  function copySkos(name: string, to: string): void {
    writeFileSync(to, readFileSync(join(SKOS, name), "utf8"));
  }

  it("lists a named .ttl file, one term per language", () => {
    const cwd = join(work, "clean");
    copySkos("vocab.ttl", join(cwd, "vocab.ttl"));
    const r = term(["list", "vocab.ttl"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toContain("Gleitsichtglas");
    expect(r.stdout).toContain("6 terms");
    expect(r.status).toBe(0);
  });

  it("never walks a .ttl or .jsonld in a directory", () => {
    const cwd = join(work, "clean");
    const before = term(["list", "docs", "-f", "json"], { cwd }).stdout;
    copySkos("vocab.ttl", join(cwd, "docs", "graph.ttl"));
    copySkos("vocab.jsonld", join(cwd, "docs", "graph.jsonld"));
    const r = term(["list", "docs", "-f", "json"], { cwd });
    expect(r.stdout).toBe(before);
    expect(r.status).toBe(0);
  });

  it.each(["vocab.ttl", "vocab.jsonld"])("reads %s from stdin with --as skos", (name) => {
    const r = term(["list", "-", "--as", "skos", "-f", "json"], { input: readFileSync(join(SKOS, name), "utf8") });
    expect(r.stderr).toBe("");
    const terms = (JSON.parse(r.stdout) as { terms: { id: string; language?: string }[] }).terms;
    expect(terms.map((t) => `${t.language ?? ""}/${t.id}`)).toContain("de/progressive-lens");
    expect(r.status).toBe(0);
  });

  it("says what it did not read, and still exits 0", () => {
    const cwd = join(work, "clean");
    copySkos("unread.ttl", join(cwd, "unread.ttl"));
    const r = term(["list", "unread.ttl"], { cwd });
    expect(r.stderr.split("\n")).toContain("manni: unread.ttl: skos:changeNote is not a term field, so 3 values were not read.");
    expect(r.status).toBe(0);
  });

  it("renders a scheme as Turtle that reads back the same", () => {
    const cwd = join(work, "clean");
    copySkos("vocab.jsonld", join(cwd, "vocab.jsonld"));
    const r = term(["write", "vocab.jsonld", "-f", "skos-ttl", "-o", "build/terms.ttl"], { cwd });
    expect(r.stderr).toBe("");
    expect(r.stdout).toBe("Wrote 6 terms to build/terms.ttl\n");
    expect(r.status).toBe(0);
    const original = term(["list", "vocab.jsonld", "-f", "json"], { cwd }).stdout;
    expect(term(["list", "build/terms.ttl", "-f", "json"], { cwd }).stdout).toBe(original);
  });

  it("refuses to rewrite a SKOS file in place", () => {
    const cwd = join(work, "clean");
    copySkos("vocab.ttl", join(cwd, "vocab.ttl"));
    const r = term(["write", "vocab.ttl"], { cwd });
    expect(r.stderr).toBe(
      "manni: vocab.ttl is SKOS and is not rewritten in place; render it with -f skos or -f skos-ttl.\n",
    );
    expect(r.status).toBe(2);
  });

  it("refuses a remote @context rather than fetching it", () => {
    const cwd = join(work, "clean");
    copySkos("remote-context.jsonld", join(cwd, "vocab.jsonld"));
    const r = term(["list", "vocab.jsonld"], { cwd });
    expect(r.stderr).toBe(
      "manni: vocab.jsonld: names the remote @context https://example.com/skos-context.jsonld, which is not fetched. Inline the context to read it.\n",
    );
    expect(r.status).toBe(2);
  });
});

describe("manni term (usage errors)", () => {
  it("no terms anywhere", () => {
    const cwd = join(work, "clean");
    rmSync(join(cwd, "docs", "terms"), { recursive: true });
    const r = term(["check"], { cwd });
    expect(r.stderr).toBe(
      "manni: no terms found. A term is a page declaring type: term, or an entry in a file declaring type: term-set.\n",
    );
    expect(r.status).toBe(2);
  });

  it("term.paths in config", () => {
    const cwd = join(work, "clean");
    writeFileSync(join(cwd, "manni.config.yaml"), "term:\n  paths: [docs]\n");
    const r = term(["check"], { cwd });
    expect(r.stderr).toBe('manni: manni.config.yaml: term does not carry "paths". Name a collection under collections:.\n');
    expect(r.status).toBe(2);
  });

  it("stdin with no --as", () => {
    const r = term(["check", "-"], { input: "" });
    expect(r.stderr).toBe("manni: reading stdin needs --as <format>.\n");
    expect(r.status).toBe(2);
  });

  // The proposal words this `no documents matched. Named paths: nowhere/.`; the
  // loader reports it through meta's target walk, in the family's own words.
  it("a path that matches nothing", () => {
    const r = term(["check", "nowhere/"]);
    expect(r.stderr).toBe('manni: File not found: "nowhere/". Check the path. Named paths resolve from the working directory.\n');
    expect(r.status).toBe(2);
  });

  it("get with no such term", () => {
    const r = term(["get", "progressive-lenz"]);
    expect(r.stderr).toBe('manni: no term "progressive-lenz". 2 terms; did you mean "progressive-lens"?\n');
    expect(r.status).toBe(2);
  });

  it("get with a name nothing is near", () => {
    const r = term(["get", "missing"]);
    expect(r.stderr).toBe('manni: no term "missing". 2 terms.\n');
    expect(r.status).toBe(2);
  });

  it("an unknown -f", () => {
    const r = term(["write", "-f", "tmx"]);
    expect(r.stderr).toBe(`manni: unknown format "tmx". Expected ${writeFormats().join(" | ")}.\n`);
    expect(r.stderr).toContain("| docbook | tbx | tbx3 | skos |");
    expect(r.status).toBe(2);
    const list = term(["list", "-f", "xml"]);
    expect(list.stderr).toBe('manni: unknown format "xml". Expected pretty | json | csv.\n');
    expect(list.status).toBe(2);
  });

  it("-f tbx with no -o", () => {
    const r = term(["write", "-f", "tbx"]);
    expect(r.stderr).toBe("manni: -f tbx needs -o <path>.\n");
    expect(r.status).toBe(2);
  });

  it("-f tbx3 with no -o", () => {
    const r = term(["write", "-f", "tbx3"]);
    expect(r.stderr).toBe("manni: -f tbx3 needs -o <path>.\n");
    expect(r.status).toBe(2);
  });

  it("-f tbx3 into a directory", () => {
    const r = term(["write", "-f", "tbx3", "-o", "out/"]);
    expect(r.stderr).toBe("manni: -f tbx3 writes one file, not a directory. Pass -o <file>.\n");
    expect(r.status).toBe(2);
  });

  it("an unmarked file in Terms/", () => {
    const cwd = join(work, "clean");
    mkdirSync(join(cwd, "styles", "Terms"), { recursive: true });
    writeFileSync(join(cwd, "styles", "Terms", "Casing.yml"), "extends: substitution\n");
    const r = term(["write", "-f", "vale", "-o", "styles"], { cwd });
    expect(r.stderr).toBe(
      "manni: styles/Terms/Casing.yml was not written by manni. Move it, or pass -o <styles directory>.\n",
    );
    expect(r.status).toBe(2);
  });

  it("an acronym named like a rule file", () => {
    const cwd = join(work, "clean");
    const page = join(cwd, "docs", "terms", "corrective-lens.md");
    writeFileSync(page, readFileSync(page, "utf8").replace("label: corrective lens", "label: corrective lens\nalt-labels: [CASING]"));
    const r = term(["write", "-f", "vale", "-o", "styles"], { cwd });
    expect(r.stderr).toBe('manni: the acronym "CASING" would replace Terms/Casing.yml. Rename the alt-label.\n');
    expect(r.status).toBe(2);
  });

  it("lint with no Vale on PATH", () => {
    const r = term(["lint"], { env: { PATH: "", Path: "" } });
    expect(r.stderr).toBe("manni: vale is not on PATH. Install Vale to lint definitions.\n");
    expect(r.status).toBe(2);
  });

  it("tools.vale.config that does not exist", () => {
    const cwd = join(work, "clean");
    writeFileSync(join(cwd, "manni.config.yaml"), `${readFileSync(join(cwd, "manni.config.yaml"), "utf8")}tools:\n  vale:\n    config: nowhere.ini\n`);
    const r = term(["lint"], { cwd });
    expect(r.stderr).toBe('manni: manni.config.yaml: tools.vale.config "nowhere.ini" does not exist.\n');
    expect(r.status).toBe(2);
  });

  it("term.manifests that does not exist", () => {
    const cwd = join(work, "clean");
    writeFileSync(join(cwd, "manni.config.yaml"), `${readFileSync(join(cwd, "manni.config.yaml"), "utf8")}term:\n  manifests:\n    - terms/missing.yaml\n`);
    const r = term(["list"], { cwd });
    expect(r.stderr).toBe('manni: manni.config.yaml: term.manifests "terms/missing.yaml" does not exist.\n');
    expect(r.status).toBe(2);
  });

  it("a severity that is not a level", () => {
    const cwd = join(work, "clean");
    writeFileSync(join(cwd, "manni.config.yaml"), `${readFileSync(join(cwd, "manni.config.yaml"), "utf8")}term:\n  severity:\n    undefined-term: fatal\n`);
    const r = term(["check"], { cwd });
    expect(r.stderr).toBe(
      'manni: manni.config.yaml: term.severity.undefined-term "fatal" is not a level. Expected notice | warning | error | off.\n',
    );
    expect(r.status).toBe(2);
  });

  it("-o without -f", () => {
    const r = term(["write", "-o", "x.json"]);
    expect(r.stderr).toBe("manni: -o needs -f <format>.\n");
    expect(r.status).toBe(2);
  });
});
