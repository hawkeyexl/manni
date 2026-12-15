export interface CheckRun {
  name: string;
  status: string;
  conclusion: string | null;
  id?: number;
  started_at?: string | null;
}
export function evaluate(
  checkRuns: CheckRun[],
  statuses?: { context: string; state: string }[],
): { state: "pass" | "fail" | "pending"; failing: string[]; pending: string[] };
