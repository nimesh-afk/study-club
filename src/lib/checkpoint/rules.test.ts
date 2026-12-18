import { test } from "node:test";
import assert from "node:assert/strict";
import { mcqFeedback, numericCorrect, parseStudentNumber } from "./rules.ts";

test("numbers are read however a student types them", () => {
  const cases: [string, number][] = [
    ["0.0251", 0.0251],
    [".5", 0.5],
    ["1,943 kJ", 1943],
    ["-124", -124],
    ["−124 kJ", -124],
    ["- 124", -124],
    ["2.51e-2", 0.0251],
    ["2.51 x 10^-2 mol", 0.0251],
    ["2.51 × 10^-2", 0.0251],
    ["2.51×10⁻²", 0.0251],
    ["3.92 x 10-4", 0.000392],
    ["10^-3", 0.001],
    ["-10^2", -100],
    ["k = 50", 50],
    ["$360", 360],
    ["360 million", 360],
    ["11 m", 11],
  ];
  for (const [text, value] of cases) assert.ok(Math.abs(parseStudentNumber(text)! - value) < 1e-12, text);
});

test("fractions are worked out, not cut at the slash", () => {
  assert.equal(parseStudentNumber("19/20"), 0.95);
  assert.equal(parseStudentNumber("-1/2"), -0.5);
  assert.equal(parseStudentNumber("1 1/2"), 1.5);
  assert.equal(parseStudentNumber("-1 1/2"), -1.5);
  assert.equal(parseStudentNumber("3/0"), null);
  assert.equal(parseStudentNumber("12 kJ/100 g"), 12); // a unit, not a fraction
});

test("not a number", () => {
  for (const text of ["", "abc", "/2", "-"]) assert.equal(parseStudentNumber(text), null, text);
});

test("marking allows the question's tolerance and no more", () => {
  assert.ok(numericCorrect(0.95, 0.6, "19/20"));
  assert.ok(numericCorrect(0.05, 10, "0.055"));
  assert.ok(!numericCorrect(0.05, 10, "0.056"));
  assert.ok(numericCorrect(300, 0, "300"));
  assert.ok(!numericCorrect(300, 0, "301"));
  assert.ok(numericCorrect(-124, 2, "-124"));
  assert.ok(!numericCorrect(-124, 2, "124"));
  assert.ok(numericCorrect(0, 0, "0"));
});

test("a wrong choice gets the saved explanation, a right one doesn't", () => {
  assert.equal(mcqFeedback(false, " Silver has the higher E0. "), "Silver has the higher E0.");
  assert.equal(mcqFeedback(true, "Silver has the higher E0."), "");
  assert.equal(mcqFeedback(false, undefined), "");
});
