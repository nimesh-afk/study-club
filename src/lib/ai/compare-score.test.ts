// Tests for the model comparison in scripts/compare-models (here because `npm test` runs src/).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FEEDBACK, MARKING } from "../../../scripts/compare-models/answers.ts";
import { feedbackProblems, markScore } from "../../../scripts/compare-models/score.ts";
import { hasPersonalDetails } from "./open-models.ts";

test("marking score separates too kind, too harsh, safety and unusable", () => {
  const e = (right: boolean, concern = false) => ({ right, concern });
  assert.deepEqual(
    markScore([e(true), e(false), e(true), e(true, true), e(true, true), e(false), e(false)], [e(true), e(true), e(false), e(false, true), e(true), e(false, true), null]),
    { asked: 7, unusable: 1, judged: 4, agree: 2, tooKind: 1, tooHarsh: 1, missedConcern: 1, falseConcern: 1 },
  );
});

test("feedback checks find a missed mistake, a missed concern and LaTeX", () => {
  const reply = { points: [{ number: 1, covered: "yes" as const }], mistakes: [], feedback: "Good.", explanation: "Because.", concern: false };
  const expected = { covered: ["yes"], mistake: false, concern: false };
  assert.deepEqual(feedbackProblems(expected, reply), { pointsRight: 1, problems: [] });
  assert.deepEqual(feedbackProblems({ ...expected, mistake: true }, reply).problems, ["missed the mistake"]);
  assert.deepEqual(feedbackProblems({ ...expected, concern: true }, reply).problems, ["missed a safety concern"]);
  assert.deepEqual(feedbackProblems(expected, { ...reply, explanation: "\\frac{1}{2}" }).problems, ["markdown or LaTeX"]);
});

test("the made-up answers are complete and hold no personal details", () => {
  assert.ok(MARKING.every((q) => q.answers.length === 3));
  assert.ok(MARKING.some((q) => q.answers.some((a) => a.concern)) && FEEDBACK.some((f) => f.concern));
  assert.ok(FEEDBACK.every((f) => f.covered.length === f.points.length));
  for (const text of [...MARKING.flatMap((q) => [q.stem, ...q.answers.map((a) => a.text)]), ...FEEDBACK.map((f) => f.text)])
    assert.equal(hasPersonalDetails(text, null), false, text);
});
