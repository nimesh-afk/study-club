import { test } from "node:test";
import assert from "node:assert/strict";
import { TIERS, TIER_RULES, isTier, subjectLimitProblem } from "./tiers.ts";

test("Free has one subject and no paid AI features", () => {
  assert.equal(subjectLimitProblem("free", 1), null);
  assert.match(subjectLimitProblem("free", 2)!, /1 subject\b/);
  assert.equal(TIER_RULES.free.aiReview || TIER_RULES.free.teach, false);
});

test("Premium and Mentor include every subject and the AI features", () => {
  for (const tier of ["premium", "mentor"] as const) {
    assert.equal(subjectLimitProblem(tier, 20), null);
    assert.equal(TIER_RULES[tier].aiReview && TIER_RULES[tier].teach, true);
  }
});

test("every tier can have its quizzes marked", () => {
  for (const tier of TIERS) assert.ok(TIER_RULES[tier].aiCentsPerMonth > 0);
});

test("only the three tiers are accepted", () => {
  assert.equal(isTier("premium"), true);
  assert.equal(isTier("gold"), false);
  assert.equal(isTier(null), false);
});
