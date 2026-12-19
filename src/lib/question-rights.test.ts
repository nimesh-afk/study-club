import { test } from "node:test";
import assert from "node:assert/strict";
import { mayShow } from "./question-rights.ts";

test("without the setting, only questions we wrote are shown", () => {
  assert.equal(mayShow("Original T05, modelled on Edrolo 3F Q10", false), true);
  assert.equal(mayShow("VCAA 2024 Section B Q5a", false), false);
});

test("a question with no label, or an odd one, is kept back", () => {
  for (const ref of [null, "", "Section B Q5c", "original T05", "Not Original T05"]) assert.equal(mayShow(ref, false), false);
});

test("with the setting, everything is shown", () => {
  assert.equal(mayShow("VCAA 2024 Section B Q5a", true), true);
});
