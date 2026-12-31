/**
 * `tools:`, the family-level home for an outside tool's settings (proposal
 * 0052, in the shape lint's 0050 recorded). Each tool gets a namespace of its
 * own keys. Vale's one key names its config file, and DITA Open Toolkit's
 * names the directory it is installed in.
 */
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { supportedExtensions } from "../../src/meta/internal.js";
import {
  PAGE_EXTENSIONS,
  claudeCliMcpConfigPath,
  configuredSystems,
  ditaOtHome,
  docDetectiveConfigPath,
  flareHome,
  parseTools,
  readerExtensions,
  readerOf,
  valeConfigPath,
} from "../../src/shared/tools.js";

const SOURCE = "manni.config.yaml";
const toError = (message: string): Error => new Error(message);
const parse = (raw: unknown) => parseTools(raw, SOURCE, toError);

describe("a reader of the operator's own (proposal 0138)", () => {
  it("is any other key with a command", () => {
    const command = ["pandoc", "--to", "plain", "{input}"];
    const tools = parse({ odt: { command }, notion: { command: ["node", "n.mjs", "--id={input}"] } });
    expect(tools).toEqual({ readers: { odt: command, notion: ["node", "n.mjs", "--id={input}"] } });
    expect(configuredSystems(tools)).toEqual(["odt", "notion"]);
    expect(readerExtensions(tools)).toEqual([".odt", ".notion"]);
    expect(readerOf(tools, "a/B.ODT")).toBe("odt");
    expect(readerOf(tools, "a/b.md")).toBeUndefined();
    expect(readerOf(tools, "a/constructor")).toBeUndefined();
  });

  it("cannot take over a format manni reads as a page", () => {
    // The literals the shared layer repeats, held to what the metadata tool reads.
    expect([...PAGE_EXTENSIONS].sort()).toEqual(supportedExtensions().map((e) => e.slice(1)).sort());
    expect(() => parse({ md: { command: ["x", "{input}"] } })).toThrow(`${SOURCE}: tools.md cannot be set. manni reads md pages itself.`);
  });

  it.each([
    ["an extension with its dot", { ".odt": { command: ["x", "{input}"] } }, 'tools has unknown key ".odt". Write the extension without its dot: odt.'],
    ["a misspelled tool", { confluense: { url: "https://x" } }, 'tools has unknown key "confluense". Supported keys: vale, dita-ot, doc-detective, claude-cli, flare, confluence, notion. A reader of your own needs a command.'],
    ["Notion with no token named", { notion: {} }, "tools.notion.tokenEnv is required."],
    ["Notion as no mapping", { notion: "yes" }, "tools.notion must be a mapping."],
    ["a blank Notion tokenEnv", { notion: { tokenEnv: " " } }, "tools.notion.tokenEnv must be the name of an environment variable."],
    ["an unknown Notion key", { notion: { url: "https://x" } }, 'tools.notion has unknown key "url". Supported keys: tokenEnv, command.'],
    ["Notion read both ways", { notion: { tokenEnv: "T", command: ["x", "{input}"] } }, 'tools.notion has unknown key "tokenEnv". Supported keys: command.'],
    ["a key with a capital", { ODT: { command: ["x", "{input}"] } }, "tools.ODT cannot name a reader. Use lowercase letters, digits and dashes, starting with a letter or digit."],
    ["a key with an underscore", { my_wiki: { command: ["x", "{input}"] } }, "tools.my_wiki cannot name a reader. Use lowercase letters, digits and dashes, starting with a letter or digit."],
    ["a key that is no name and has no command", { "My Reader": {} }, 'tools has unknown key "My Reader".'],
    ["another key", { odt: { command: ["x", "{input}"], url: "y" } }, 'tools.odt has unknown key "url". Supported keys: command.'],
    ["a string", { odt: { command: "pandoc {input}" } }, "tools.odt.command must be a list of strings: the program, then its arguments."],
    ["no {input}", { odt: { command: ["pandoc"] } }, "tools.odt.command must hold {input} exactly once."],
    ["{input} twice", { odt: { command: ["x", "{input}", "{input}"] } }, "tools.odt.command must hold {input} exactly once."],
  ])("refuses %s", (_, raw, message) => {
    expect(() => parse(raw)).toThrow(`${SOURCE}: ${message}`);
  });
});

describe("parseTools", () => {
  it("reads Vale's config path", () => {
    expect(parse({ vale: { config: ".vale.ini" } })).toEqual({
      vale: { config: ".vale.ini" },
    });
  });

  it("accepts a Vale namespace with no keys", () => {
    expect(parse({ vale: {} })).toEqual({ vale: {} });
  });

  it("accepts an empty tools mapping", () => {
    expect(parse({})).toEqual({});
  });

  it("treats a bare `tools:` as no tools", () => {
    expect(parse(null)).toEqual({});
  });

  it.each([
    ["a list", ["vale"]],
    ["a string", "vale"],
  ])("refuses tools given as %s", (_label, raw) => {
    expect(() => parse(raw)).toThrow(`${SOURCE}: "tools" must be a mapping.`);
  });

  it("refuses a tool it does not know, naming the ones it does", () => {
    expect(() => parse({ prettier: {} })).toThrow(
      `${SOURCE}: tools has unknown key "prettier". Supported keys: vale, dita-ot, doc-detective, claude-cli, flare, confluence, notion. A reader of your own needs a command.`,
    );
  });

  it("refuses a Vale namespace that is not a mapping", () => {
    expect(() => parse({ vale: ".vale.ini" })).toThrow(
      `${SOURCE}: tools.vale must be a mapping.`,
    );
  });

  it("refuses a Vale key it does not know", () => {
    expect(() => parse({ vale: { command: ["vale"] } })).toThrow(
      `${SOURCE}: tools.vale has unknown key "command". Supported keys: config.`,
    );
  });

  it.each([
    ["empty", ""],
    ["blank", "   "],
    ["a number", 3],
    ["a list", [".vale.ini"]],
  ])("refuses a Vale config path that is %s", (_label, config) => {
    expect(() => parse({ vale: { config } })).toThrow(
      `${SOURCE}: tools.vale.config must be a non-empty string.`,
    );
  });
});

describe("valeConfigPath", () => {
  // `ConfigFile.dir` is always absolute.
  const dir = join(process.cwd(), "repo", "root");

  it("resolves the config path against the config file's directory", () => {
    expect(valeConfigPath({ vale: { config: ".vale.ini" } }, dir)).toBe(
      join(dir, ".vale.ini"),
    );
  });

  it("keeps an absolute path as written", () => {
    const absolute = join(process.cwd(), "styles", ".vale.ini");
    expect(valeConfigPath({ vale: { config: absolute } }, dir)).toBe(absolute);
  });

  it("is undefined when no path is set, so Vale finds its own", () => {
    expect(valeConfigPath({}, dir)).toBeUndefined();
    expect(valeConfigPath({ vale: {} }, dir)).toBeUndefined();
  });
});

describe("parseTools: DITA Open Toolkit", () => {
  it("reads the installation directory", () => {
    expect(parse({ "dita-ot": { home: "/opt/dita-ot" } })).toEqual({
      "dita-ot": { home: "/opt/dita-ot" },
    });
  });

  it("reads it beside Vale, because a namespace is per tool", () => {
    expect(
      parse({ vale: { config: ".vale.ini" }, "dita-ot": { home: "/opt/dita-ot" } }),
    ).toEqual({
      vale: { config: ".vale.ini" },
      "dita-ot": { home: "/opt/dita-ot" },
    });
  });

  it("accepts the namespace with no keys", () => {
    expect(parse({ "dita-ot": {} })).toEqual({ "dita-ot": {} });
  });

  it("refuses a key it never reads", () => {
    expect(() => parse({ "dita-ot": { path: "/opt/dita-ot" } })).toThrow(
      `${SOURCE}: tools.dita-ot has unknown key "path". Supported keys: home.`,
    );
  });

  it("refuses a home that is not a usable string", () => {
    for (const home of ["", "   ", 7, null, []]) {
      expect(() => parse({ "dita-ot": { home } })).toThrow(
        `${SOURCE}: tools.dita-ot.home must be a non-empty string.`,
      );
    }
  });

  it("refuses a namespace that is not a mapping", () => {
    expect(() => parse({ "dita-ot": "/opt/dita-ot" })).toThrow(
      `${SOURCE}: tools.dita-ot must be a mapping.`,
    );
  });
});

describe("ditaOtHome", () => {
  const dir = join(process.cwd(), "repo", "root");

  it("resolves a relative home against the config file's directory", () => {
    expect(ditaOtHome({ "dita-ot": { home: "vendor/dita-ot" } }, dir)).toBe(
      join(dir, "vendor", "dita-ot"),
    );
  });

  it("keeps an absolute home as written", () => {
    const absolute = join(process.cwd(), "opt", "dita-ot");
    expect(ditaOtHome({ "dita-ot": { home: absolute } }, dir)).toBe(absolute);
  });

  // Unset means the `dita` on PATH, which is how a person runs it.
  it("is undefined when no home is set", () => {
    expect(ditaOtHome({}, dir)).toBeUndefined();
    expect(ditaOtHome({ "dita-ot": {} }, dir)).toBeUndefined();
  });
});

describe("parseTools: Doc Detective", () => {
  it("reads the config path", () => {
    expect(parse({ "doc-detective": { config: ".doc-detective.json" } })).toEqual({
      "doc-detective": { config: ".doc-detective.json" },
    });
  });

  it("accepts the namespace with no keys", () => {
    expect(parse({ "doc-detective": {} })).toEqual({ "doc-detective": {} });
  });

  it("refuses a key it never reads", () => {
    expect(() => parse({ "doc-detective": { input: "docs" } })).toThrow(
      `${SOURCE}: tools.doc-detective has unknown key "input". Supported keys: config.`,
    );
  });

  it("refuses a config that is not a usable string", () => {
    for (const config of ["", "   ", 7, null, []]) {
      expect(() => parse({ "doc-detective": { config } })).toThrow(
        `${SOURCE}: tools.doc-detective.config must be a non-empty string.`,
      );
    }
  });

  it("refuses a namespace that is not a mapping", () => {
    expect(() => parse({ "doc-detective": ".doc-detective.json" })).toThrow(
      `${SOURCE}: tools.doc-detective must be a mapping.`,
    );
  });
});

describe("docDetectiveConfigPath", () => {
  const dir = join(process.cwd(), "repo", "root");

  it("resolves a relative path against the config file's directory", () => {
    expect(
      docDetectiveConfigPath({ "doc-detective": { config: "ci/.doc-detective.json" } }, dir),
    ).toBe(join(dir, "ci", ".doc-detective.json"));
  });

  it("keeps an absolute path as written", () => {
    const absolute = join(process.cwd(), "dd.json");
    expect(docDetectiveConfigPath({ "doc-detective": { config: absolute } }, dir)).toBe(absolute);
  });

  it("is undefined when no path is set, so Doc Detective finds its own", () => {
    expect(docDetectiveConfigPath({}, dir)).toBeUndefined();
    expect(docDetectiveConfigPath({ "doc-detective": {} }, dir)).toBeUndefined();
  });
});

describe("parseTools: Claude Code", () => {
  it("reads model, maxTurns and mcpConfig", () => {
    expect(
      parse({ "claude-cli": { model: "sonnet", maxTurns: 10, mcpConfig: ".mcp.tasks.json" } }),
    ).toEqual({ "claude-cli": { model: "sonnet", maxTurns: 10, mcpConfig: ".mcp.tasks.json" } });
  });

  it("accepts the namespace with no keys", () => {
    expect(parse({ "claude-cli": {} })).toEqual({ "claude-cli": {} });
  });

  it("refuses a key it never reads, naming the three it does", () => {
    expect(() => parse({ "claude-cli": { command: "claude" } })).toThrow(
      `${SOURCE}: tools.claude-cli has unknown key "command". Supported keys: model, maxTurns, mcpConfig.`,
    );
  });

  it("refuses a model that is not a usable string", () => {
    for (const model of ["", "   ", 7, null]) {
      expect(() => parse({ "claude-cli": { model } })).toThrow(
        `${SOURCE}: tools.claude-cli.model must be a non-empty string.`,
      );
    }
  });

  it("refuses a maxTurns that is not a positive integer", () => {
    for (const maxTurns of [0, -1, 2.5, "50", null]) {
      expect(() => parse({ "claude-cli": { maxTurns } })).toThrow(
        `${SOURCE}: tools.claude-cli.maxTurns must be a positive integer.`,
      );
    }
  });

  it("refuses an mcpConfig that is not a usable string", () => {
    expect(() => parse({ "claude-cli": { mcpConfig: "" } })).toThrow(
      `${SOURCE}: tools.claude-cli.mcpConfig must be a non-empty string.`,
    );
  });

  it("refuses a namespace that is not a mapping", () => {
    expect(() => parse({ "claude-cli": "sonnet" })).toThrow(
      `${SOURCE}: tools.claude-cli must be a mapping.`,
    );
  });
});

describe("claudeCliMcpConfigPath", () => {
  const dir = join(process.cwd(), "repo", "root");

  it("resolves a relative path against the config file's directory", () => {
    expect(claudeCliMcpConfigPath({ "claude-cli": { mcpConfig: ".mcp.tasks.json" } }, dir)).toBe(
      join(dir, ".mcp.tasks.json"),
    );
  });

  it("is undefined when none is set", () => {
    expect(claudeCliMcpConfigPath({}, dir)).toBeUndefined();
  });
});

describe("parseTools: MadCap Flare", () => {
  it("reads the target and the home", () => {
    expect(parse({ flare: { target: "HTML5", home: "Flare.app" } })).toEqual({
      flare: { target: "HTML5", home: "Flare.app" },
    });
  });

  it("accepts the namespace with no keys", () => {
    expect(parse({ flare: {} })).toEqual({ flare: {} });
  });

  it("refuses a key it never reads", () => {
    expect(() => parse({ flare: { project: "Widget.flprj" } })).toThrow(
      `${SOURCE}: tools.flare has unknown key "project". Supported keys: target, home.`,
    );
  });

  it.each(["target", "home"])("refuses a %s that is not a usable string", (key) => {
    for (const value of ["", "   ", 7, null, ["HTML5"]]) {
      expect(() => parse({ flare: { [key]: value } })).toThrow(
        `${SOURCE}: tools.flare.${key} must be a non-empty string.`,
      );
    }
  });

  it("refuses a namespace that is not a mapping", () => {
    expect(() => parse({ flare: "HTML5" })).toThrow(`${SOURCE}: tools.flare must be a mapping.`);
  });
});

describe("flareHome", () => {
  const dir = join(process.cwd(), "repo", "root");

  it("resolves a relative home against the config file's directory", () => {
    expect(flareHome({ flare: { home: "vendor/Flare.app" } }, dir)).toBe(
      join(dir, "vendor", "Flare.app"),
    );
  });

  it("keeps an absolute home as written", () => {
    const absolute = join(process.cwd(), "opt", "Flare.app");
    expect(flareHome({ flare: { home: absolute } }, dir)).toBe(absolute);
  });

  // Unset means the madbuild on PATH.
  it("is undefined when no home is set", () => {
    expect(flareHome({}, dir)).toBeUndefined();
    expect(flareHome({ flare: { target: "HTML5" } }, dir)).toBeUndefined();
  });
});
