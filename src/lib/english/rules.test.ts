import { test } from "node:test";
import assert from "node:assert/strict";
import { CRITERIA, ENGLISH_OPEN, MAX_WORDS, MIN_WORDS, pieceProblem, tidyFeedback, wordCount } from "./rules.ts";

test("English is switched off", () => {
  assert.equal(ENGLISH_OPEN, false);
});

test("four criteria, each with its own key", () => {
  assert.equal(CRITERIA.length, 4);
  assert.equal(new Set(CRITERIA.map((c) => c.key)).size, 4);
});

test("a piece must be a sensible length", () => {
  assert.equal(wordCount("  one two\nthree  "), 3);
  assert.match(pieceProblem("word ".repeat(MIN_WORDS - 1)) ?? "", /at least/);
  assert.equal(pieceProblem("word ".repeat(MIN_WORDS)), null);
  assert.equal(pieceProblem("word ".repeat(MAX_WORDS)), null);
  assert.match(pieceProblem("word ".repeat(MAX_WORDS + 1)) ?? "", /under/);
});

test("feedback never carries a mark, grade or score", () => {
  const raw = {
    criteria: [
      { key: "argument" as const, strength: "You name the contention clearly.", next_step: "This would score 8/10 with more on tone." },
      { key: "evidence" as const, strength: "Good short quotes. Mark: 7", next_step: "Analyse the quote about the car park." },
    ],
    overall: "A solid B+ grade piece overall.",
    try_next: "Out of 30 I'd say 21.",
  };
  const tidy = tidyFeedback(raw);
  assert.deepEqual(
    tidy.criteria.map((c) => c.key),
    ["argument", "persuasion", "evidence", "expression"],
  );
  assert.equal(tidy.criteria[0].strength, "You name the contention clearly.");
  assert.equal(tidy.criteria[0].next_step, "");
  assert.equal(tidy.criteria[2].strength, "");
  assert.equal(tidy.criteria[2].next_step, "Analyse the quote about the car park.");
  assert.equal(tidy.overall, "");
  assert.equal(tidy.try_next, "");
});

test("long comments are cut short, so feedback can't become a rewritten essay", () => {
  const long = "Try this. ".repeat(100);
  const tidy = tidyFeedback({ criteria: [{ key: "expression", strength: long, next_step: "" }], overall: long, try_next: long });
  assert.ok(tidy.criteria[3].strength.length <= 320);
  assert.ok(tidy.overall.length <= 320);
  assert.ok(tidy.try_next.length <= 240);
});
