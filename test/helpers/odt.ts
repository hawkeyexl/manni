/** An `.odt` of plain paragraphs: the least the format allows. */
import { writeZip } from "../../src/graph/core/zip.js";

export function odt(paragraphs: readonly string[]): Buffer {
  const body = paragraphs.map((text) => `<text:p>${text}</text:p>`).join("");
  return writeZip([
    { name: "mimetype", data: Buffer.from("application/vnd.oasis.opendocument.text"), store: true },
    {
      name: "content.xml",
      data: Buffer.from(
        `<office:document-content xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0"><office:body><office:text>${body}</office:text></office:body></office:document-content>`,
      ),
    },
  ]);
}
