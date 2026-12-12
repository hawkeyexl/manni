import { describe, expect, it } from "vitest";
import { splitDocDetectiveArgs } from "../../src/test/cli.js";

describe("splitDocDetectiveArgs", () => {
  it.each([
    [["docs"], ["docs"], []],
    [["docs", "--shard", "2/4"], ["docs"], ["--shard", "2/4"]],
    [["--shard", "2/4", "docs"], [], ["--shard", "2/4", "docs"]],
    [["a.md", "b.md", "--retries=2"], ["a.md", "b.md"], ["--retries=2"]],
    [["docs/", "--", "-c", "dd.json"], ["docs/"], ["--", "-c", "dd.json"]],
    [["-"], ["-"], []],
    [[], [], []],
  ])("%j → paths %j, Doc Detective %j", (operands, paths, rest) => {
    expect(splitDocDetectiveArgs(operands)).toEqual({ paths, docDetectiveArgs: rest });
  });
});
