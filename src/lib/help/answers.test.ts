import assert from "node:assert/strict";
import { test } from "node:test";
import { ANSWERS, GROUPS, findAnswers } from "./answers.ts";

test("every answer has its own link and a group on the page", () => {
  assert.equal(new Set(ANSWERS.map((a) => a.id)).size, ANSWERS.length);
  for (const a of ANSWERS) assert.ok(GROUPS.includes(a.group) && /^[a-z-]+$/.test(a.id) && a.answer.length > 0);
  for (const g of GROUPS) assert.ok(ANSWERS.some((a) => a.group === g), g);
});

test("everyday words find the right answer first", () => {
  const first = (q: string) => findAnswers(q)[0]?.id;
  assert.equal(first("I forgot my password"), "code-wrong");
  assert.equal(first("code in spam"), "no-code");
  assert.equal(first("charged twice"), "refund");
  assert.equal(first("card declined"), "payment-failed");
  assert.equal(first("how do I cancel?"), "cancel");
  assert.equal(first("delete my account"), "download-delete");
});

test("nothing typed shows everything, and nonsense shows nothing", () => {
  assert.equal(findAnswers("  ").length, ANSWERS.length);
  assert.equal(findAnswers("zzzz").length, 0);
  assert.equal(findAnswers("how do i").length, 0);
});

test("a match starts at the start of a word", () => {
  assert.ok(!findAnswers("rice").some((a) => a.id === "premium"));
});
