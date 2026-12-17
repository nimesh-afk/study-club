import { test } from "node:test";
import assert from "node:assert/strict";
import { examLabel } from "./exam-label.ts";

test("VCAA questions show the exam, then the question", () => {
  assert.equal(examLabel("VCAA 2024 Section A Q27"), "VCAA 2024 · Section A Q27");
  assert.equal(examLabel("VCAA 2025 NHT Section B Q7a(ii)"), "VCAA 2025 NHT · Section B Q7a(ii)");
  assert.equal(examLabel("VCAA 2024 Exam 1 Q7biii"), "VCAA 2024 Exam 1 · Q7biii");
  assert.equal(examLabel("VCAA 2024 NHT Exam 2 Section A Q5"), "VCAA 2024 NHT Exam 2 · Section A Q5");
});

test("other questions have no label", () => {
  assert.equal(examLabel("Original T05, modelled on Edrolo 4A Q15"), null);
  assert.equal(examLabel("Edrolo Ch4 4A Q12a"), null);
  assert.equal(examLabel("Section B Q5c"), null);
  assert.equal(examLabel(null), null);
});
