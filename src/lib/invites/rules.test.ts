import assert from "node:assert/strict";
import { test } from "node:test";
import { checkJoinRequest, codeFrom, isCode, subjectsOnJoining, tierOnJoining } from "./rules.ts";

const good = { name: "  Sam  Lee ", email: " Sam@Example.com ", year: "12", subjects: ["CHEM34", "nope"], agreed: true };

test("a good request is tidied, and unknown subjects are dropped", () => {
  assert.deepEqual(checkJoinRequest(good, 1), {
    ok: true,
    request: { email: "sam@example.com", display_name: "Sam Lee", year_level: 12, subjects: ["CHEM34"] },
  });
});

test("nothing gets through without a name, email, year, subject and the 16-or-over tick", () => {
  for (const bad of [{ name: " " }, { name: "x".repeat(61) }, { email: "sam" }, { year: "9" }, { year: "13" }, { year: "" }, { subjects: ["nope"] }, { agreed: false }])
    assert.equal(checkJoinRequest({ ...good, ...bad }, Infinity).ok, false, JSON.stringify(bad));
});

test("codes have the shape the database accepts", () => {
  for (const b of [0, 31, 255]) assert.ok(isCode(codeFrom(new Uint8Array(12).fill(b))));
  for (const bad of ["", "abc", "ABCDEFGHJKMN", "abcdefghjkm1", "../../mentor"]) assert.equal(isCode(bad), false);
});

test("without a friend's link you start on Free with one subject", () => {
  assert.equal(tierOnJoining(false), "free");
  const two = { ...good, subjects: ["CHEM34", "METH34"] };
  assert.equal(checkJoinRequest(two, subjectsOnJoining(false)).ok, false);
  assert.equal(checkJoinRequest(two, subjectsOnJoining(true)).ok, tierOnJoining(true) === "premium");
});

test("at most five subjects, because the database refuses more", () => {
  const six = ["BIOL34", "CHEM34", "GENM34", "METH34", "PHYS34", "SPEC34"];
  assert.equal(checkJoinRequest({ ...good, subjects: six }, Infinity).ok, false);
  assert.equal(checkJoinRequest({ ...good, subjects: six.slice(1) }, Infinity).ok, true);
});
