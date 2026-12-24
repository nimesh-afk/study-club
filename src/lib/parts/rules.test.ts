// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { partLevel, partQueue, partScores, practiceLeft } from "./rules.ts";

const a = (questionId: string, right: boolean, at: string) => ({ questionId, right, at });

test("each question counts once, by its latest answer, for every part it tests", () => {
  const partsOf = new Map([
    ["q1", ["p1"]],
    ["q2", ["p1", "p2"]],
    ["q3", ["p2"]],
  ]);
  const scores = partScores(
    [
      a("q1", false, "2026-12-20T01:00:00Z"),
      a("q1", true, "2026-12-22T01:00:00Z"), // fixed later: counts as right
      a("q2", false, "2026-12-21T01:00:00Z"),
      a("q3", true, "2026-12-21T01:00:00Z"),
      a("q9", true, "2026-12-21T01:00:00Z"), // no part: ignored
    ],
    partsOf,
  );
  assert.deepEqual(scores.get("p1"), { tried: 2, right: 1 });
  assert.deepEqual(scores.get("p2"), { tried: 2, right: 1 });
  assert.equal(scores.size, 2);
});

test("colours wait for enough answers, then follow the bands", () => {
  assert.equal(partLevel(undefined), "untried");
  assert.equal(partLevel({ tried: 0, right: 0 }), "untried");
  assert.equal(partLevel({ tried: 2, right: 0 }), "few");
  assert.equal(partLevel({ tried: 3, right: 1 }), "red"); // 33%
  assert.equal(partLevel({ tried: 5, right: 3 }), "amber"); // 60%: not red
  assert.equal(partLevel({ tried: 7, right: 5 }), "amber"); // 71%
  assert.equal(partLevel({ tried: 7, right: 6 }), "green"); // 86%
  assert.equal(partLevel({ tried: 20, right: 17 }), "green"); // exactly 85%
});

test("practice: missed cards due again first, then the rest by due date, never a card already done today", () => {
  const now = new Date("2026-12-24T10:00:00Z");
  const card = (id: string, due: string) => ({ id, objective_id: "t", state: 2, due });
  const cards = [
    card("later", "2027-01-05T00:00:00Z"),
    card("overdue", "2026-12-20T00:00:00Z"),
    card("missed", "2026-12-24T09:50:00Z"), // answered today, wrong, back after 10 minutes
    card("doneToday", "2026-12-26T00:00:00Z"), // answered today, right
    card("soon", "2026-12-25T00:00:00Z"),
  ];
  const order = partQueue(cards, new Set(["missed", "doneToday"]), now).map((c) => c.id);
  assert.deepEqual(order, ["missed", "overdue", "soon", "later"]);
});

test("practice comes in sessions, like daily review", () => {
  assert.deepEqual(practiceLeft(0, 4, 10, null), { left: 4, finished: false });
  assert.deepEqual(practiceLeft(3, 20, 10, null), { left: 7, finished: false });
  assert.deepEqual(practiceLeft(10, 5, 10, null), { left: 0, finished: true });
  assert.deepEqual(practiceLeft(10, 5, 10, 10), { left: 5, finished: false }); // asked for another
});
