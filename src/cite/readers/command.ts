/**
 * A reader of the operator's own, for any system or format manni does not
 * read itself (proposal 0138): `tools.<name>.command`.
 *
 * The command prints the page's text, one block per line. It runs without a
 * shell, from the config file's directory, with `{input}` replaced by the
 * page's id or the file's path. It is the operator's own configuration, so no
 * grant gates it. What it prints is taken as it is, less trailing spaces and
 * blank lines, so the rule for what a line is belongs to the command.
 *
 * Any failure stops the run. A command cannot say "there is no such page" in a
 * way manni could trust, and a broken one must not read as a page to stop
 * citing.
 */
import { exited, outputTail, realExec } from "../../shared/exec.js";
import { READER_INPUT } from "../../shared/tools.js";
import { PageReadError } from "../errors.js";

/** How long a command may take. A document converter's first start is slow. */
const TIMEOUT_MS = 60_000;

export async function commandText(
  label: string,
  command: readonly string[],
  input: string,
  cwd: string,
): Promise<string> {
  const argv = command.map((part) => part.replace(READER_INPUT, () => input));
  /** The command as its author would name it: what it runs, without the page. */
  const named = command.filter((part) => part !== READER_INPUT).join(" ");
  const result = await realExec(argv, { cwd, timeoutMs: TIMEOUT_MS });
  if (result.spawnError !== undefined) throw new PageReadError(`${label}: ${named} could not start: ${result.spawnError}`);
  if (result.timedOut) throw new PageReadError(`${label}: ${named} timed out after ${String(TIMEOUT_MS)}ms.`);
  if (result.code !== 0) {
    const said = outputTail(result);
    throw new PageReadError(`${label}: ${named} ${exited(result.code)}${said === "" ? "." : `: ${said}`}`);
  }
  const lines = result.stdout
    .replace(/^\uFEFF/, "")
    .split(/\r?\n/)
    .map((line) => line.trimEnd())
    .filter((line) => line !== "");
  if (lines.length === 0) throw new PageReadError(`${label}: ${named} printed no text.`);
  return lines.join("\n");
}
