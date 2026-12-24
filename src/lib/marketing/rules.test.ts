import assert from "node:assert/strict";
import { test } from "node:test";
import { HEADLINE_TEST } from "./config.ts";
import { chanceBetter, checkWaitlistEntry, pickVariant, signupCutoff, sourceFrom, testVerdict } from "./rules.ts";

const good = { email: " Pat@Example.com ", year: "12", subjects: ["CHEM34", "nope"], need: "routine", price: "", agreed: true };

test("a good sign-up is tidied, and unknown choices are dropped", () => {
  const r = checkWaitlistEntry(good);
  assert.deepEqual(r, {
    ok: true,
    entry: { email: "pat@example.com", year_level: 12, subjects: ["CHEM34"], need: "routine", price_band: null },
  });
});

test("a sign-up needs an email, a year, a subject and the tick", () => {
  for (const bad of [
    { email: "pat" },
    { email: "a@b.com, c@d.com" },
    { email: "<script>@x.com" },
    { year: "9" },
    { year: "" },
    { subjects: ["nope"] },
    { subjects: ["BIOL34", "CHEM34", "GENM34", "METH34", "PHYS34", "SPEC34"] }, // the database takes five
    { agreed: false },
  ])
    assert.equal(checkWaitlistEntry({ ...good, ...bad }).ok, false, JSON.stringify(bad));
});

test("our own label beats the site they came from, and unknown labels can't fill the table", () => {
  assert.equal(sourceFrom("school", "https://www.google.com/", "x.app"), "school");
  assert.equal(sourceFrom("made-up", "", "x.app"), "other");
  assert.equal(sourceFrom(null, "https://www.google.com.au/", "x.app"), "search");
  assert.equal(sourceFrom(null, "https://l.facebook.com/l.php", "x.app"), "facebook");
  assert.equal(sourceFrom(null, "https://notfacebook.com/", "x.app"), "other");
  assert.equal(sourceFrom(null, "https://x.app/privacy", "x.app"), "direct");
  assert.equal(sourceFrom(null, "", "x.app"), "direct");
});

test("the wording depends only on the number, and every wording gets used", () => {
  const seen = new Set([0, 1, 2, 3].map((n) => pickVariant(HEADLINE_TEST.variants, n).id));
  assert.equal(seen.size, HEADLINE_TEST.variants.length);
});

test("chance of being better: even when equal, high when clearly ahead", () => {
  const r = (id: string, visits: number, joins: number) => ({ id, visits, joins });
  assert.ok(Math.abs(chanceBetter(r("a", 200, 10), r("b", 200, 10)) - 0.5) < 0.001);
  assert.ok(chanceBetter(r("a", 400, 40), r("b", 400, 16)) > 0.99);
  assert.ok(chanceBetter(r("a", 400, 16), r("b", 400, 40)) < 0.01);
});

test("no winner before enough days and visitors, however good it looks", () => {
  const lopsided = [{ id: "a", visits: 400, joins: 40 }, { id: "b", visits: 400, joins: 10 }];
  assert.equal(testVerdict(lopsided, 5)?.state, "collecting");
  assert.equal(testVerdict([{ id: "a", visits: 30, joins: 9 }, { id: "b", visits: 30, joins: 0 }], 20)?.state, "collecting");
  assert.deepEqual([testVerdict(lopsided, 14)?.state, testVerdict(lopsided, 14)?.leader], ["winner", "a"]);
});

test("a test that can't decide stops after eight weeks", () => {
  const close = [{ id: "a", visits: 300, joins: 15 }, { id: "b", visits: 300, joins: 14 }];
  assert.equal(testVerdict(close, 30)?.state, "collecting");
  assert.equal(testVerdict(close, 56)?.state, "no-difference");
});

test("sign-ups are kept for 12 months, as the privacy page says", () => {
  assert.equal(signupCutoff(new Date("2027-12-24T15:17:00Z")).toISOString(), "2026-12-24T15:17:00.000Z");
});
