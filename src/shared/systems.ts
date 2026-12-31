/**
 * Pages that live in another system, such as Confluence (proposal 0138).
 *
 * A page there has no path. It is named `<system>:<id>`, on the command line,
 * in `collections[].paths` and as a manifest key, and that name is the same
 * whatever directory a run started in. Every place that turns a file label
 * into a path asks here first.
 *
 * A system's name has two characters or more, so a Windows drive is not one.
 * An id has no dot and no slash, so a page file is never taken for one, and
 * never starts with a dash, so a reader's command never takes one for an option.
 */
const PAGE = /^([a-z][a-z0-9-]+):([A-Za-z0-9][A-Za-z0-9_-]*)$/;
/** `<system>:` and anything after it, but not a URL. */
const NAMED = /^([a-z][a-z0-9-]+):(?!\/\/)/;

export interface SystemPage {
  system: string;
  id: string;
}

/** The page `label` names in another system, or undefined for a file. */
export function systemPage(label: string): SystemPage | undefined {
  const [, system, id] = PAGE.exec(label) ?? [];
  return system === undefined || id === undefined ? undefined : { system, id };
}

/** The system a path, a glob or a page name starts with, or undefined for a file. */
export function systemOf(entry: string): string | undefined {
  return NAMED.exec(entry)?.[1];
}

/** Whether `pattern` is `<system>:**`, every page of it a manifest names. */
export function isWholeSystem(pattern: string): boolean {
  return systemOf(pattern) !== undefined && pattern.endsWith(":**");
}

/**
 * The pages a run covers in other systems, which every command that takes
 * them selects by this one rule. `<system>:**` is each page a manifest cites.
 * A page named by its id is itself, cited or not. A run with none of these and
 * no file has nothing to read, and is empty.
 */
export function selectSystemPages(
  inputs: readonly string[],
  cited: readonly string[],
  exclude: readonly string[] = [],
): string[] {
  const pages = inputs.flatMap((input) =>
    isWholeSystem(input) ? cited.filter((label) => systemPatternCovers(input, label)) : [input],
  );
  return [...new Set(pages)].filter((label) => !exclude.some((pattern) => systemPatternCovers(pattern, label)));
}

/** Whether `<system>:**` or `<system>:<id>` covers the page `label`. */
export function systemPatternCovers(pattern: string, label: string): boolean {
  if (pattern === label) return true;
  return isWholeSystem(pattern) && systemPage(label)?.system === systemOf(pattern);
}
