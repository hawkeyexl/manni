export interface Review {
  user: { login: string; type?: string } | null;
  state: string;
  body?: string | null;
}
export interface Comment {
  id: number;
  in_reply_to_id?: number;
  user: { login: string } | null;
  body: string;
}
export interface PullRequest {
  number: number;
  created_at: string;
  merged_at: string;
  reviews: Review[];
  comments: Comment[];
}
export interface Spread {
  median: number | null;
  p95: number | null;
}
export interface Outcomes {
  counts: Record<string, number>;
  wrong: string[];
}
export function percentile(values: number[], p: number): number | null;
export function botRounds(reviews: Review[]): number;
export function outcomeTally(comments: Comment[]): Outcomes;
export function summarize(
  prs: PullRequest[],
  mainSubjects: string[],
): {
  prs: number;
  humanApprovals: Spread;
  botRounds: Spread;
  hoursToMerge: Spread;
  reverts: number;
  outcomes: Outcomes;
};
