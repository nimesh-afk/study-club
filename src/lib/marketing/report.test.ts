import assert from "node:assert/strict";
import { test } from "node:test";
import { summarise, type CountRow, type SignupRow } from "./report.ts";

const visit = (day: string, variant: string, source: string, n: number, event: CountRow["event"] = "visit"): CountRow => ({ day, page: "/", variant, source, event, n });
const join = (created_at: string, variant: string, source: string): SignupRow => ({
  id: created_at, email: "a@b.com", year_level: 12, subjects: ["CHEM34", "METH34"], need: "routine", price_band: null, variant, source, first_page: "/", created_at,
});
const plan = { started: "2027-01-10", variants: [{ id: "a", headline: "", intro: "" }, { id: "b", headline: "", intro: "" }] };

test("weeks, channels and wordings add up, by Melbourne days", () => {
  const s = summarise(
    [visit("2027-01-20", "a", "search", 30), visit("2027-01-14", "b", "search", 10), visit("2027-01-13", "a", "school", 5), visit("2027-01-20", "a", "search", 4, "form_start"), visit("2027-01-20", "a", "guide", 50, "view")],
    // 19 January at 14:30 in UTC is already the 20th in Melbourne.
    [join("2027-01-19T14:30:00Z", "a", "search"), join("2027-01-12T01:00:00Z", "a", "school")],
    plan,
    new Date("2027-01-20T02:00:00Z"),
  );
  assert.deepEqual(s.week, { visits: 40, joins: 1 });
  assert.deepEqual(s.weekBefore, { visits: 5, joins: 1 });
  assert.deepEqual(s.sources, [
    { id: "search", visits: 40, starts: 4, joins: 1 },
    { id: "school", visits: 5, starts: 0, joins: 1 },
    { id: "guide", visits: 0, starts: 0, joins: 0 },
  ]);
  assert.deepEqual(s.variants, [{ id: "a", visits: 50, joins: 2 }, { id: "b", visits: 0, joins: 0 }]);
  assert.deepEqual(s.pages, [{ id: "/", visits: 45, joins: 2 }]);
  assert.equal(s.testDays, 10);
  assert.deepEqual(s.subjects, [["CHEM34", 2], ["METH34", 2]]);
});

test("the students' page is counted apart from the parents' numbers", () => {
  const s = summarise(
    [visit("2027-01-20", "a", "direct", 10), { ...visit("2027-01-20", "none", "friend", 25), page: "/try" }, { ...visit("2027-01-01", "none", "friend", 9), page: "/try" }],
    [],
    plan,
    new Date("2027-01-20T02:00:00Z"),
  );
  assert.deepEqual([s.week.visits, s.studentVisits, s.sources.length, s.pages.length], [10, 25, 1, 1]);
});

test("nothing yet is all zeros", () => {
  const s = summarise([], [], plan, new Date("2027-01-01T00:00:00Z"));
  assert.deepEqual([s.week, s.sources, s.testDays, s.needs], [{ visits: 0, joins: 0 }, [], 0, []]);
});
