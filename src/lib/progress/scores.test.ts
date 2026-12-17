// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { addScores, needsPractice, percent, topicScores, weakestTopics } from "./scores.ts";

const a = (questionId: string, topicId: string, right: boolean, at: string) => ({ questionId, topicId, right, at });

test("each question counts once, by its latest answer, in any order", () => {
  const scores = topicScores([
    a("q1", "t1", true, "2026-12-17T02:00:00Z"),
    a("q1", "t1", false, "2026-12-15T02:00:00Z"),
    a("q2", "t1", false, "2026-12-17T02:00:00.5+00:00"),
    a("q3", "t2", true, "2026-12-17T02:00:00Z"),
  ]);
  assert.deepEqual(scores.get("t1"), { tried: 2, right: 1 });
  assert.deepEqual(scores.get("t2"), { tried: 1, right: 1 });
  assert.deepEqual(addScores([scores.get("t1"), scores.get("t2"), undefined]), { tried: 3, right: 2 });
});

test("percent never rounds up to 100, and handles nothing tried", () => {
  assert.equal(percent(199, 200), 99);
  assert.equal(percent(0, 0), 0);
});

test("needs practice only after enough questions", () => {
  assert.equal(needsPractice({ tried: 4, right: 0 }), false);
  assert.equal(needsPractice({ tried: 5, right: 2 }), true);
  assert.equal(needsPractice({ tried: 5, right: 3 }), false);
});

test("topics to help with: only ones that need practice, weakest first, no more than asked for", () => {
  const scores = new Map([
    ["fine", { tried: 10, right: 8 }],
    ["tooFew", { tried: 4, right: 0 }],
    ["half", { tried: 10, right: 5 }],
    ["weak", { tried: 10, right: 2 }],
    ["third", { tried: 9, right: 3 }],
  ]);
  assert.deepEqual(weakestTopics(scores, 2).map((t) => t.topicId), ["weak", "third"]);
  assert.deepEqual(weakestTopics(new Map(), 3), []);
});
