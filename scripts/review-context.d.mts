export interface Review {
  user: { login: string } | null;
  state: string;
  commit_id?: string | null;
  body?: string | null;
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
export function priorFindings(comments: ReviewComment[], reviews?: Review[]): string;
export function canApprove(
  pr: { user?: { type: string }; author_association?: string } | undefined,
): boolean;
