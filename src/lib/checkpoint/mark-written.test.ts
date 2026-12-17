// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { markWritten } from "./mark-written.ts";

const right = (number: number) => ({ number, correct: true, feedback: "", concern: false });
const empty = (number: number) => ({ number, correct: false, feedback: "", concern: false });
const distress = (number: number) => ({ number, correct: false, feedback: "Please talk to someone.", concern: true });

test("everything marked the first time: one call", async () => {
  let calls = 0;
  const marks = await markWritten(["a", "b"], async () => (calls++, [right(1), { ...empty(2), feedback: "Missed x" }]));
  assert.equal(calls, 1);
  assert.deepEqual(marks.map((m) => m?.correct), [true, false]);
});

test("answers skipped because of a distress message are asked for again", async () => {
  const asked: string[][] = [];
  const marks = await markWritten(["a", "sad", "c"], async (items) => {
    asked.push(items);
    return asked.length === 1 ? [empty(1), distress(2)] : [right(1), right(2)];
  });
  assert.deepEqual(asked[1], ["a", "c"]);
  assert.deepEqual(marks.map((m) => m?.correct), [true, false, true]);
  assert.equal(marks[1]?.concern, true);
});

test("still unmarked stays null, never wrong", async () => {
  assert.deepEqual(await markWritten(["a"], async () => [empty(1)]), [null]);
});

test("a failed second call keeps the concern, otherwise it fails", async () => {
  const failing = (first: ReturnType<typeof right>[]) => {
    let calls = 0;
    return async () => {
      if (calls++) throw new Error("down");
      return first;
    };
  };
  const marks = await markWritten(["a", "sad"], failing([distress(2)]));
  assert.equal(marks[0], null);
  assert.equal(marks[1]?.concern, true);
  await assert.rejects(markWritten(["a", "b"], failing([right(1)])));
});
