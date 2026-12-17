import assert from "node:assert/strict";
import { test } from "node:test";
import type { CoverageItem } from "../notes/decide.ts";
import { EXPLAIN_MAX_CHARS, EXPLAIN_MIN_CHARS, explanationPasses, explanationProblem, textCutoff, tidyFeedback } from "./rules.ts";

const items = (...covered: CoverageItem["covered"][]): CoverageItem[] => covered.map((c, i) => ({ point: `p${i}`, covered: c }));
const slip = [{ said: "a", correction: "b" }];

test("passes at 80% of key points, with partly counting half", () => {
  assert.equal(explanationPasses(items("yes", "yes", "yes", "yes", "no"), []), true);
  assert.equal(explanationPasses(items("yes", "yes", "yes", "partly", "partly"), []), true);
  assert.equal(explanationPasses(items("yes", "yes", "yes", "partly", "no"), []), false);
});

test("a mistake about a key point stops a pass, however much is covered", () => {
  assert.equal(explanationPasses(items("yes", "yes"), slip), false);
});

test("nothing to compare with is never a pass", () => {
  assert.equal(explanationPasses([], []), false);
});

test("too short and too long are caught before any AI call, spaces don't count", () => {
  assert.notEqual(explanationProblem("x".repeat(EXPLAIN_MIN_CHARS - 1)), null);
  assert.notEqual(explanationProblem("x" + " ".repeat(EXPLAIN_MIN_CHARS)), null);
  assert.equal(explanationProblem("x".repeat(EXPLAIN_MIN_CHARS)), null);
  assert.equal(explanationProblem("x".repeat(EXPLAIN_MAX_CHARS)), null);
  assert.notEqual(explanationProblem("x".repeat(EXPLAIN_MAX_CHARS + 1)), null);
});

test("text is deleted after 30 days", () => {
  assert.equal(textCutoff(new Date("2027-03-31T00:00:00Z")).toISOString(), "2027-03-01T00:00:00.000Z");
});

test("feedback keeps two things to add and drops blanks", () => {
  const tidy = tidyFeedback({ went_well: " Good ", to_add: ["a", " ", "b", "c"], mistakes: [...slip, { said: "", correction: "x" }], question: "Why?" });
  assert.deepEqual(tidy, { went_well: "Good", to_add: ["a", "b"], mistakes: slip, question: "Why?" });
});
