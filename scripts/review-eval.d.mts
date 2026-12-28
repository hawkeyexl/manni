export interface Case {
  id: string;
  introduced_by: number;
  base: string;
  head: string;
  bug: { path: string; lines: [number, number]; summary: string } | null;
  fixed_by: string | null;
}
export interface Result {
  id: string;
  ran: boolean;
  hit: boolean | null;
  falsePositives: number;
  /** The model that reviewed the case. Only the `score` command sets it. */
  model?: string;
  /** Set when the reviewer launched too few subagents, so the case has no score. */
  skippedAgents?: boolean;
}
/** `findings` is null when the reviewer wrote none, not even an empty list. */
export function scoreCase(
  c: Pick<Case, "id"> & { bug: { path: string; lines: [number, number] } | null },
  findings: { path: string; line: number }[] | null,
): Result;
export function report(results: Result[]): string;
