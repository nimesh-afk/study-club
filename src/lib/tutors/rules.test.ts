import { test } from "node:test";
import assert from "node:assert/strict";
import { TUTORS_OPEN, activeStudentsByTutor, melbourneMonth, previousMonth, quizCounts } from "./rules.ts";

test("tutors are switched off", () => {
  assert.equal(TUTORS_OPEN, false);
});

test("months are Melbourne months", () => {
  // 31 January 14:00 UTC is 1 February 01:00 in Melbourne (summer time).
  assert.equal(melbourneMonth("2027-01-31T14:00:00Z"), "2027-02");
  assert.equal(melbourneMonth("2027-01-31T12:59:00Z"), "2027-01");
  assert.equal(previousMonth("2027-01"), "2026-12");
  assert.equal(previousMonth("2027-11"), "2027-10");
});

test("the monthly count matches made-up data", () => {
  const links = [
    { tutor_id: "t1", student_id: "a" },
    { tutor_id: "t1", student_id: "b" },
    { tutor_id: "t1", student_id: "c" },
    { tutor_id: "t2", student_id: "d" },
    { tutor_id: "t2", student_id: "a" }, // shared: counts for both
  ];
  const activity = [
    { student_id: "a", at: "2027-02-03T01:00:00Z" },
    { student_id: "a", at: "2027-02-04T01:00:00Z" }, // twice: still one student
    { student_id: "b", at: "2027-01-20T01:00:00Z" }, // last month
    { student_id: "c", at: "2027-01-31T14:30:00Z" }, // 1 Feb in Melbourne
    { student_id: "x", at: "2027-02-05T01:00:00Z" }, // not a tutor's student
  ];
  const feb = activeStudentsByTutor(links, activity, "2027-02");
  assert.deepEqual(feb.get("t1"), { students: 3, active: 2 });
  assert.deepEqual(feb.get("t2"), { students: 2, active: 1 });
  const jan = activeStudentsByTutor(links, activity, "2027-01");
  assert.deepEqual(jan.get("t1"), { students: 3, active: 1 });
  assert.deepEqual(jan.get("t2"), { students: 2, active: 0 });
});

test("a tutor sees quizzes tried and passed in the last 7 days, not unfinished ones", () => {
  const now = new Date("2027-02-10T00:00:00Z");
  const counts = quizCounts(
    [
      { status: "marked", passed: true, created_at: "2027-02-09T00:00:00Z" },
      { status: "marked", passed: false, created_at: "2027-02-08T00:00:00Z" },
      { status: "open", passed: null, created_at: "2027-02-09T00:00:00Z" },
      { status: "marked", passed: true, created_at: "2027-01-30T00:00:00Z" },
    ],
    now,
  );
  assert.deepEqual(counts, { tried: 2, passed: 1 });
});
