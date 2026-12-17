import { test } from "node:test";
import assert from "node:assert/strict";
import { allRows } from "./all-rows.ts";

// Acts like Supabase: never more than 1,000 rows, whatever is asked for.
const table = (size: number) => {
  const rows = Array.from({ length: size }, (_, i) => i);
  const calls: number[] = [];
  const load = async (from: number, to: number) => {
    calls.push(from);
    return { data: rows.slice(from, Math.min(to + 1, from + 1000)), error: null };
  };
  return { rows, calls, load };
};

test("reads every row, past the 1,000 limit", async () => {
  for (const size of [0, 1, 999, 1000, 1001, 2500]) {
    const t = table(size);
    assert.deepEqual(await allRows<number>(t.load), t.rows, `${size} rows`);
  }
});

test("stops after the last batch", async () => {
  const t = table(2500);
  await allRows(t.load);
  assert.deepEqual(t.calls, [0, 1000, 2000]);
});

test("an error in any batch is not hidden", async () => {
  const t = table(1500);
  const failing = async (from: number, to: number) => (from ? { data: null, error: new Error("down") } : t.load(from, to));
  await assert.rejects(allRows(failing));
});
