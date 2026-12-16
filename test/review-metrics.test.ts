/** Guard for `scripts/review-metrics.mjs` (proposal 0135). */
import { describe, expect, it } from "vitest";
import { botRounds, outcomeTally, percentile, summarize } from "../scripts/review-metrics.mjs";

const BOT = "claude[bot]";
const review = (login: string, state: string, body = "1 Nit") => ({
  user: { login, type: login === BOT ? "Bot" : "User" },
  state,
  body,
});

it("takes the nearest-rank percentile", () => {
  expect(percentile([], 50)).toBeNull();
  expect(percentile([3, 1, 2], 50)).toBe(2);
  expect(percentile([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], 95)).toBe(10);
});

it("counts bot summaries as rounds, dismissed ones included", () => {
  const reviews = [
    review(BOT, "COMMENTED"),
    review(BOT, "DISMISSED"),
    review(BOT, "APPROVED"),
    review(BOT, "PENDING"),
    review(BOT, "COMMENTED", ""), // the wrapper around an inline comment
    review(BOT, "COMMENTED", "No security findings"),
    review("hawkeyexl", "APPROVED"),
  ];
  expect(botRounds(reviews)).toBe(3);
});

describe("outcomeTally", () => {
  const finding = (id: number, body: string, login = BOT) => ({ id, user: { login }, body });
  const reply = (id: number, to: number, body: string) => ({ id, in_reply_to_id: to, user: { login: "a" }, body });

  it("takes the last outcome reply on each bot thread", () => {
    const comments = [
      finding(1, "**Important** x"),
      reply(2, 1, "outcome: wrong, it's handled upstream"),
      reply(3, 1, "Outcome: fixed"),
      finding(4, "**Nit** y"),
      reply(5, 4, "outcome: didn’t matter"),
      finding(6, "a question", "human"),
      reply(7, 6, "outcome: wrong"),
      finding(8, "**Important** z"),
    ];
    expect(outcomeTally(comments)).toEqual({
      counts: { fixed: 1, wrong: 0, intentional: 0, "didn't matter": 1, untagged: 1 },
      wrong: [],
    });
  });

  it("quotes the first line of a finding marked wrong", () => {
    const comments = [finding(1, "**Important** races on close\nmore"), reply(2, 1, "outcome: wrong")];
    expect(outcomeTally(comments).wrong).toEqual(["**Important** races on close"]);
  });
});

it("summarizes approvals, rounds, hours to merge, reverts and outcomes", () => {
  const pr = (number: number, hours: number, reviews: ReturnType<typeof review>[]) => ({
    number,
    created_at: "2026-12-01T00:00:00Z",
    merged_at: new Date(Date.UTC(2026, 11, 1, hours)).toISOString(),
    reviews,
    comments: [
      { id: 1, user: { login: BOT }, body: `**Important** in ${number}` },
      { id: 2, in_reply_to_id: 1, user: { login: "a" }, body: "outcome: wrong" },
    ],
  });
  const s = summarize(
    [
      pr(1, 10, [review(BOT, "APPROVED")]),
      pr(2, 2, [review(BOT, "COMMENTED"), review(BOT, "APPROVED"), review("hawkeyexl", "APPROVED")]),
    ],
    ['Revert "feat: x"', "revert: y", "fix: revert a thing"],
  );
  expect(s).toMatchObject({
    prs: 2,
    humanApprovals: { median: 0, p95: 1 },
    botRounds: { median: 1, p95: 2 },
    hoursToMerge: { median: 2, p95: 10 },
    reverts: 2,
    outcomes: { counts: { wrong: 2, untagged: 0 }, wrong: ["#1: **Important** in 1", "#2: **Important** in 2"] },
  });
});
