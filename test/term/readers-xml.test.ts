/**
 * The XML helpers the TBX, DITA, DocBook and Flare readers share. xmldom
 * builds a new list of an element's children, walking every child, each time
 * `children` is read, so a helper that read it per child would make a read
 * quadratic in the entries one parent holds.
 */
import { DOMParser, type Element } from "@xmldom/xmldom";
import { describe, expect, it } from "vitest";
import { childrenOf } from "../../src/term/core/readers/xml.js";

/** `el` with its `children` getter counting each read. */
function counted(el: Element): { reads: () => number } {
  let reads = 0;
  const proto = Object.getPrototypeOf(el) as object;
  Object.defineProperty(el, "children", {
    get(this: Element): unknown {
      reads += 1;
      return Reflect.get(proto, "children", this);
    },
  });
  return { reads: () => reads };
}

describe("childrenOf", () => {
  it("reads an element's children once, however many it has", () => {
    const body = new DOMParser().parseFromString(`<body>${"<entry/>".repeat(500)}<other/></body>`, "text/xml").documentElement;
    if (body === null) throw new Error("no root");
    const { reads } = counted(body);
    expect(childrenOf(body)).toHaveLength(501);
    expect(reads()).toBe(1);
    expect(childrenOf(body, "entry")).toHaveLength(500);
    expect(reads()).toBe(2);
  });
});
