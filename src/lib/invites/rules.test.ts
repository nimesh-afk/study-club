import assert from "node:assert/strict";
import { test } from "node:test";
import { checkJoinRequest, codeFrom, isCode } from "./rules.ts";

const good = { name: "  Sam  Lee ", email: " Sam@Example.com ", year: "12", subjects: ["CHEM34", "nope"], agreed: true };

test("a good request is tidied, and unknown subjects are dropped", () => {
  assert.deepEqual(checkJoinRequest(good), {
    ok: true,
    request: { email: "sam@example.com", display_name: "Sam Lee", year_level: 12, subjects: ["CHEM34"] },
  });
});

test("nothing gets through without a name, email, year, subject and the 16-or-over tick", () => {
  for (const bad of [{ name: " " }, { name: "x".repeat(61) }, { email: "sam" }, { year: "9" }, { year: "13" }, { year: "" }, { subjects: ["nope"] }, { agreed: false }])
    assert.equal(checkJoinRequest({ ...good, ...bad }).ok, false, JSON.stringify(bad));
});

test("codes have the shape the database accepts", () => {
  for (const b of [0, 31, 255]) assert.ok(isCode(codeFrom(new Uint8Array(12).fill(b))));
  for (const bad of ["", "abc", "ABCDEFGHJKMN", "abcdefghjkm1", "../../mentor"]) assert.equal(isCode(bad), false);
});
