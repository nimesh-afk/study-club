import { test } from "node:test";
import assert from "node:assert/strict";
import { pointsToCheck, suggestRating, tidyMistakes } from "./rules.ts";
import type { CoverageItem } from "../notes/decide.ts";

const points = (...covered: CoverageItem["covered"][]) => covered.map((c, i) => ({ point: `p${i}`, covered: c }));
const slip = [{ said: "a", correction: "b" }];

test("every point covered and nothing wrong suggests Good", () => {
  assert.equal(suggestRating(points("yes", "yes"), []), "good");
});

test("a mistake or a thin point suggests Hard, even when the rest is there", () => {
  assert.equal(suggestRating(points("yes", "yes"), slip), "hard");
  assert.equal(suggestRating(points("yes", "partly"), []), "hard");
  assert.equal(suggestRating(points("yes", "no"), []), "hard");
});

test("under half covered suggests Again", () => {
  assert.equal(suggestRating(points("yes", "no", "no"), []), "again");
  assert.equal(suggestRating(points("no"), []), "again");
});

test("without marking points, the model answer is what's checked", () => {
  assert.deepEqual(pointsToCheck({ model_answer: " x ", marking_points: [] }), ["x"]);
  assert.deepEqual(pointsToCheck({ model_answer: "x", marking_points: ["a", " "] }), ["a"]);
  assert.deepEqual(pointsToCheck({}), []);
});

test("half-filled mistakes are dropped", () => {
  assert.deepEqual(tidyMistakes([{ said: "a", correction: " " }, ...slip]), slip);
});
