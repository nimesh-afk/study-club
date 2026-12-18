import { test } from "node:test";
import assert from "node:assert/strict";
import { FLAG_NOTE_MAX, readFlag, reasonsFor } from "./rules.ts";

const good = { questionId: "11111111-1111-4111-8111-111111111111", reason: "confusing", note: "  which gas? ", place: "quiz" };

test("before the answer is shown, a student can't say it's wrong", () => {
  assert.ok(!reasonsFor(false).includes("answer") && !reasonsFor(false).includes("marking"));
  assert.ok(reasonsFor(true).includes("answer") && reasonsFor(true).includes("marking"));
});

test("a good flag is tidied", () => {
  assert.deepEqual(readFlag(good), { ...good, note: "which gas?" });
  assert.deepEqual(readFlag({ ...good, note: " " }), { ...good, note: null });
});

test("bad flags get a message", () => {
  for (const change of [
    { questionId: "x" },
    { place: "home" },
    { reason: "" },
    { reason: "toString" },
    { note: "x".repeat(FLAG_NOTE_MAX + 1) },
    { reason: "other", note: "" },
  ])
    assert.equal(typeof readFlag({ ...good, ...change }), "string", JSON.stringify(change).slice(0, 60));
});
