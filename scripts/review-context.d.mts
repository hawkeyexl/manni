export interface Review {
  user: { login: string } | null;
  state: string;
  commit_id?: string | null;
  body?: string | null;
  submitted_at?: string;
}
export interface ReviewComment {
  user: { login: string } | null;
  path: string;
  line?: number | null;
  body: string;
  in_reply_to_id?: number;
}
export function reviewRound(reviews: Review[]): { round: number; lastSha: string };
export function reviewEffort(files: string[]): "light" | "standard" | "deep";
export function reviewModel(files: string[]): string;
export function priorFindings(comments: ReviewComment[], reviews?: Review[]): string;
export function openFindings(
  threads: {
    isResolved: boolean;
    path: string;
    line: number | null;
    comments: { nodes: { body: string; author: { login: string } | null }[] };
  }[],
): string[];
export function canApprove(
  pr: { user?: { type: string } } | undefined,
  permission: string,
  security: string | undefined,
): boolean;
export function wasPosted(
  reviews: Review[],
  run: { head: string; since: string; kind: "review" | "security" },
): boolean;
