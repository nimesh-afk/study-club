import { test } from "node:test";
import assert from "node:assert/strict";
import { countByWeek, isThisWeek, studyWeek, subjectWeek, weekTotal } from "./week.ts";

// Wednesday 10 March 2027, 1 pm in Melbourne (UTC+11).
const NOW = new Date("2027-03-10T02:00:00Z");
// Noon in Melbourne on a March date, as the database stores it.
const noon = (day: number, month = "03") => `2027-${month}-${String(day).padStart(2, "0")}T01:00:00Z`;

test("a week runs Monday to Sunday and counts each day once", () => {
  const w = studyWeek([noon(8), noon(8), noon(10), noon(7)], NOW); // 7 March is last Sunday
  assert.deepEqual(w.days.map((d) => d.studied), [true, false, true, false, false, false, false]);
  assert.equal(w.days[2].isToday, true);
  assert.equal(w.studied, 2);
  assert.equal(w.goal, 5);
});

test("days change at midnight in Melbourne, not in London", () => {
  // 11:30 pm on Sunday and 12:30 am on Monday, Melbourne time.
  assert.equal(studyWeek(["2027-03-07T12:30:00Z"], NOW).studied, 0);
  assert.equal(studyWeek(["2027-03-07T13:30:00Z"], NOW).studied, 1);
});

test("on a Sunday the week is still the one that started last Monday", () => {
  const sunday = new Date("2027-03-14T02:00:00Z");
  const w = studyWeek([noon(8)], sunday);
  assert.equal(w.studied, 1);
  assert.equal(w.days[6].isToday, true);
});

test("weeks in a row: this week only counts once it meets the goal, and never ends the run early", () => {
  const lastWeek = [1, 2, 3, 4, 5].map((d) => noon(d));
  const weekBefore = [22, 23, 24, 25, 26].map((d) => noon(d, "02"));
  assert.equal(studyWeek([...lastWeek, ...weekBefore, noon(8)], NOW).weeksInARow, 2);
  assert.equal(studyWeek([...weekBefore, noon(8)], NOW).weeksInARow, 0);
  const thisWeek = [8, 9, 10, 11, 12].map((d) => noon(d));
  assert.equal(studyWeek([...thisWeek, ...lastWeek], new Date("2027-03-12T02:00:00Z")).weeksInARow, 2);
});

test("nothing yet, and the week daylight saving ends", () => {
  assert.equal(studyWeek([], NOW).weeksInARow, 0);
  // Clocks go back on Sunday 4 April 2027; Monday 29 March to Sunday 4 April is one week.
  const w = studyWeek([noon(29), "2027-04-04T13:30:00Z"], new Date("2027-04-04T13:45:00Z"));
  assert.equal(w.studied, 2);
});

test("questions this week and last week", () => {
  assert.deepEqual(countByWeek([noon(8), noon(9), noon(7), noon(1), "2027-02-28T01:00:00Z"], NOW), { thisWeek: 2, lastWeek: 2 });
});

test("this week starts on Monday", () => {
  assert.equal(isThisWeek(noon(8), NOW), true);
  assert.equal(isThisWeek(noon(7), NOW), false);
});

test("each subject has its own goal, and extra days in one don't count for another", () => {
  const sunday = new Date("2027-03-14T02:00:00Z");
  const everyDay = studyWeek([8, 9, 10, 11, 12, 13, 14].map((d) => noon(d)), sunday);
  const oneDay = studyWeek([noon(8)], sunday);
  assert.deepEqual(weekTotal([everyDay, oneDay]), { studied: 6, goal: 10 });
  assert.deepEqual(weekTotal([]), { studied: 0, goal: 0 });
});

test("a subject's week only counts its own topics", () => {
  const studied = [
    { topicId: "chem1", at: noon(8) },
    { topicId: "chem2", at: noon(9) },
    { topicId: "bio1", at: noon(10) },
  ];
  assert.equal(subjectWeek(studied, [{ id: "chem1" }, { id: "chem2" }], NOW).studied, 2);
  assert.equal(subjectWeek(studied, [{ id: "bio1" }], NOW).studied, 1);
  assert.equal(subjectWeek(studied, [], NOW).studied, 0);
});
