import assert from "node:assert/strict";
import { test } from "node:test";
import { WAITLIST_SUBJECTS } from "./config.ts";
import { TRY_QUESTIONS } from "./try-questions.ts";

test("every subject has three questions with four different options", () => {
  assert.deepEqual(Object.keys(TRY_QUESTIONS).sort(), WAITLIST_SUBJECTS.map((s) => s.code as string).sort());
  for (const [code, questions] of Object.entries(TRY_QUESTIONS)) {
    assert.equal(questions.length, 3, code);
    for (const { q, options } of questions) assert.equal(new Set(options).size, 4, q);
    // Always pressing the same letter never gets all three.
    assert.equal(new Set(questions.map((x) => x.right)).size, 3, code);
  }
});

test("the students' page never mentions past exams or textbooks", () => {
  assert.doesNotMatch(JSON.stringify(TRY_QUESTIONS), /VCAA|NHT|Edrolo|past exam|textbook/i);
});
