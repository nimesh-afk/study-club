// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { melbourneDate, todayTarget, topicPace } from "./plan.ts";

const noon = (date: string) => new Date(`${date}T01:00:00Z`); // late morning in Melbourne
const counts = { questions: 1067, started: 0, newToday: 0, newReady: 60, dueReady: 0 };

test("the day changes at midnight in Melbourne", () => {
  assert.equal(melbourneDate(new Date("2026-12-31T12:59:00Z")), "2026-12-31");
  assert.equal(melbourneDate(new Date("2026-12-31T13:00:00Z")), "2027-01-01");
});

test("topic pace: before, during and after the plan", () => {
  assert.equal(topicPace(0, 20, noon("2026-12-18"))?.text, "Starts 1 January: a new topic about every 10 days");
  assert.equal(topicPace(0, 20, noon("2027-01-01"))?.behind, false);
  assert.equal(topicPace(0, 20, noon("2027-01-11"))?.behind, false);
  assert.equal(topicPace(0, 20, noon("2027-01-12"))?.text, "1 topic behind the plan (all topics by 30 July)");
  assert.equal(topicPace(1, 20, noon("2027-01-12"))?.text, "On track for all topics by 30 July");
  assert.equal(topicPace(19, 20, noon("2027-07-30"))?.behind, false);
  assert.equal(topicPace(18, 20, noon("2027-07-31"))?.text, "2 topics behind the plan (all topics by 30 July)");
  assert.equal(topicPace(20, 20, noon("2027-08-01"))?.text, "All topics done. Keep reviewing until 30 October");
  assert.equal(topicPace(20, 20, noon("2027-10-31")), null);
  assert.equal(topicPace(0, 0, noon("2027-03-01")), null);
});

test("today's new questions spread what's left over the study days, and don't move during the day", () => {
  assert.deepEqual(todayTarget(counts, noon("2027-01-01")), { newLeft: 8, reviewLeft: 0, moreAfterQuiz: false });
  assert.deepEqual(todayTarget({ ...counts, started: 5, newToday: 5, newReady: 55, dueReady: 3 }, noon("2027-01-01")), {
    newLeft: 3,
    reviewLeft: 3,
    moreAfterQuiz: false,
  });
  assert.equal(todayTarget({ ...counts, started: 12, newToday: 12 }, noon("2027-01-01"))?.newLeft, 0);
});

test("a deck without enough new questions asks for the next quiz", () => {
  assert.deepEqual(todayTarget({ ...counts, newReady: 2 }, noon("2027-01-01")), { newLeft: 2, reviewLeft: 0, moreAfterQuiz: true });
});

test("far behind is capped, finished is zero, and there's no target outside the plan", () => {
  assert.equal(todayTarget(counts, noon("2027-07-29"))?.newLeft, 20);
  assert.equal(todayTarget(counts, noon("2027-09-01"))?.newLeft, 20);
  assert.deepEqual(todayTarget({ ...counts, started: 1067, newReady: 0, dueReady: 9 }, noon("2027-09-01")), {
    newLeft: 0,
    reviewLeft: 9,
    moreAfterQuiz: false,
  });
  assert.equal(todayTarget(counts, noon("2026-12-31")), null);
  assert.equal(todayTarget(counts, noon("2027-10-31")), null);
});
