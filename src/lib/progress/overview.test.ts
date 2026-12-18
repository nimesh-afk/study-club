import { test } from "node:test";
import assert from "node:assert/strict";
import { studentOverview, type StudentRecord } from "./overview.ts";
import type { Stage } from "./stages.ts";

// Wednesday 10 March 2027, 1 pm in Melbourne.
const NOW = new Date("2027-03-10T02:00:00Z");
const noon = (day: number) => `2027-03-${String(day).padStart(2, "0")}T01:00:00Z`;
type S = { id: string; name: string };
type T = { id: string; subject_id: string; title: string | null; statement: string };
const topic = (id: string, subject_id: string): T => ({ id, subject_id, title: `Topic ${id}`, statement: "" });

const record = (change: Partial<StudentRecord<S, T>> = {}): StudentRecord<S, T> => ({
  subjects: [{ id: "chem", name: "Chemistry" }, { id: "bio", name: "Biology" }],
  topics: [topic("c1", "chem"), topic("c2", "chem"), topic("b1", "bio"), topic("p1", "psych")],
  stages: new Map<string, Stage>([["c1", "practising"]]),
  scores: new Map([["c1", { tried: 10, right: 9 }], ["c2", { tried: 10, right: 3 }], ["p1", { tried: 10, right: 0 }]]),
  reviews: [{ topicId: "c1", at: noon(8) }, { topicId: "c1", at: noon(8) }, { topicId: "c1", at: noon(3) }],
  passes: [{ topicId: "c1", at: noon(9) }],
  ...change,
});

test("counts for one student", () => {
  const o = studentOverview(record(), NOW);
  assert.deepEqual(o.subjects.map((s) => [s.subject.name, s.done, s.topics.length, s.week.studied]), [["Chemistry", 1, 2, 2], ["Biology", 0, 1, 0]]);
  assert.deepEqual(o.studyDays, { studied: 2, goal: 10 });
  assert.deepEqual(o.reviewed, { thisWeek: 2, lastWeek: 1 });
  assert.deepEqual(o.passed, [{ title: "Topic c1", subject: "Chemistry" }]);
});

test("a subject the student doesn't take never shows", () => {
  const o = studentOverview(record(), NOW);
  assert.deepEqual(o.right, { tried: 20, right: 12 });
  assert.deepEqual(o.help.map((h) => h.title), ["Topic c2"]);
  assert.deepEqual(studentOverview(record({ reviews: [{ topicId: "p1", at: noon(8) }] }), NOW).reviewed, { thisWeek: 0, lastWeek: 0 });
  assert.deepEqual(studentOverview(record({ passes: [{ topicId: "p1", at: noon(9) }] }), NOW).passed, []);
});

test("a subject with no topics yet is left out, and a new student has zeros", () => {
  const o = studentOverview(record({ subjects: [{ id: "new", name: "New" }], stages: new Map(), scores: new Map(), reviews: [], passes: [] }), NOW);
  assert.deepEqual(o.subjects, []);
  assert.deepEqual(o.studyDays, { studied: 0, goal: 0 });
  assert.deepEqual(o.right, { tried: 0, right: 0 });
});

test("subjects behind the year plan are named", () => {
  const many = Array.from({ length: 20 }, (_, i) => topic(`c${i}`, "chem"));
  assert.deepEqual(studentOverview(record({ topics: many, stages: new Map() }), NOW).behind, ["Chemistry"]);
});
