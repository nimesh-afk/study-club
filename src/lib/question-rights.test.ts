import { test } from "node:test";
import assert from "node:assert/strict";
import { mayShow, questionFilters, rightsFor } from "./question-rights.ts";

const BOOK = "Original T05, modelled on Edrolo 3F Q10";
const OURS = ["Original T05, from the course 1", "Original T09, assessor report gap 1", "Original T05, General Maths top-up draft 3"];
const VCAA = "VCAA 2024 Section B Q5a";

test("without the setting, only questions we wrote are shown", () => {
  assert.equal(mayShow(BOOK, "original"), true);
  for (const ref of OURS) assert.equal(mayShow(ref, "original"), true);
  assert.equal(mayShow(VCAA, "original"), false);
});

test("a question with no label, or an odd one, is kept back", () => {
  for (const ref of [null, "", "Section B Q5c", "original T05", "Not Original T05"]) {
    assert.equal(mayShow(ref, "original"), false);
    assert.equal(mayShow(ref, "own"), false);
  }
});

test("with the setting, everything is shown", () => {
  assert.equal(mayShow(VCAA, "all"), true);
  assert.equal(mayShow(BOOK, "all"), true);
});

test("a paying account never gets a book-modelled or VCAA question, only our own", () => {
  assert.equal(mayShow(BOOK, "own"), false);
  assert.equal(mayShow("Original T05, modelled on EDROLO Ch3 Review Q2", "own"), false);
  assert.equal(mayShow(VCAA, "own"), false);
  for (const ref of OURS) assert.equal(mayShow(ref, "own"), true);
});

test("paying wins over the admin's setting (VCAA's permission is for paid use)", () => {
  assert.equal(rightsFor(true, true), "own");
  assert.equal(rightsFor(false, true), "own");
  assert.equal(rightsFor(true, false), "all");
  assert.equal(rightsFor(false, false), "original");
});

test("the database query asks for the same thing", () => {
  assert.deepEqual(questionFilters("all"), { like: null, notIlike: null });
  assert.deepEqual(questionFilters("original"), { like: "Original %", notIlike: null });
  assert.deepEqual(questionFilters("own"), { like: "Original %", notIlike: "%edrolo%" });
});

test("a tutor's student gets only our own questions, unless the admin switches others on", () => {
  assert.equal(rightsFor(false, false, true), "own");
  assert.equal(rightsFor(true, false, true), "all");
  assert.equal(rightsFor(true, true, true), "own");
});
