// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { improvements } from "./improvement.ts";
import { cleanMs, median, showTime } from "./times.ts";

const at = (n: number) => new Date(Date.UTC(2026, 0, n)).toISOString();

test("compares first and latest answers to the same questions, in any order", () => {
  const result = improvements(
    [
      { studentId: "s", questionId: "q1", right: true, at: at(9), ms: 20_000 },
      { studentId: "s", questionId: "q1", right: false, at: at(1), ms: 60_000 },
      { studentId: "s", questionId: "q1", right: false, at: at(5), ms: 90_000 },
      { studentId: "s", questionId: "q2", right: true, at: at(1), ms: 5_000 }, // only once
      { studentId: "t", questionId: "q1", right: true, at: at(2), ms: 1_000 }, // someone else
    ],
    new Set(["q1", "q2"]),
  );
  assert.deepEqual(result.get("s"), { repeated: 1, firstRight: 0, latestRight: 1, timed: 1, firstMs: 60_000, latestMs: 20_000 });
  assert.equal(result.has("t"), false);
});

test("self-marked answers don't count, and only timed multiple choice is timed", () => {
  const twice = (questionId: string, right: boolean | null, ms: number | null) =>
    [1, 2].map((n) => ({ studentId: "s", questionId, right, at: at(n), ms }));
  const r = improvements([...twice("self", null, 900), ...twice("number", true, 900), ...twice("untimed", true, null)], new Set(["self", "untimed"]));
  assert.deepEqual(r.get("s"), { repeated: 2, firstRight: 2, latestRight: 2, timed: 0, firstMs: null, latestMs: null });
});

test("times from the browser are checked", () => {
  assert.equal(cleanMs("1234.6"), 1235);
  for (const bad of ["", "abc", -5, 0, NaN, Infinity, 600_001, null, undefined, {}]) assert.equal(cleanMs(bad), null);
});

test("median and showing times", () => {
  assert.deepEqual([median([]), median([3, 1, 2]), median([4, 1, 2, 3])], [null, 2, 2.5]);
  assert.deepEqual([showTime(400), showTime(45_000), showTime(60_000), showTime(80_400)], ["1 s", "45 s", "1 min", "1 min 20 s"]);
});
