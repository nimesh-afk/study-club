import assert from "node:assert/strict";
import { test } from "node:test";
import { canAgreeForSelf, stillHasToAgree } from "./consent.ts";

test("only Years 10 to 12 can agree for themselves", () => {
  assert.deepEqual([null, 7, 9, 10, 12].map(canAgreeForSelf), [false, false, false, true, true]);
});

test("a student waits at the welcome page until they agree", () => {
  const student = { role: "student", agrees_for_self: true, self_agreed_at: null };
  assert.equal(stillHasToAgree(student), true);
  assert.equal(stillHasToAgree({ ...student, self_agreed_at: "2027-01-01" }), false);
  assert.equal(stillHasToAgree({ ...student, agrees_for_self: false }), false); // a parent agreed
  assert.equal(stillHasToAgree({ ...student, role: "parent" }), false);
});
