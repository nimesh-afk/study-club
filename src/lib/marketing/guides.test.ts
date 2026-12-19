import assert from "node:assert/strict";
import { test } from "node:test";
import { HEADLINE_TEST } from "./config.ts";
import { GUIDES } from "./guides.ts";

// Words we never use in public, because we can't back them up (docs/MARKETING.md).
const BANNED = /guarantee|best in|number one|#1|boost (your|their) atar|raise (your|their) atar|proven to|limited (time|spots|places)|only \d+ (spots|places)|edrolo|endorsed|approved by/i;

test("guides have safe addresses, short descriptions and no banned claims", () => {
  assert.equal(new Set(GUIDES.map((g) => g.slug)).size, GUIDES.length);
  for (const g of GUIDES) {
    assert.match(g.slug, /^[a-z0-9-]{3,80}$/);
    assert.ok(g.description.length <= 160, `${g.slug}: description is ${g.description.length} characters`);
    assert.match(g.updated, /^\d{4}-\d{2}-\d{2}$/);
    assert.doesNotMatch(JSON.stringify(g), BANNED);
    for (const s of g.sources) assert.match(s.url, /^https:\/\//);
  }
});

test("headline tests: short ids from this test, no banned claims, and VCE is marked as a trade mark", () => {
  for (const v of HEADLINE_TEST.variants) {
    assert.ok(v.id.startsWith(`${HEADLINE_TEST.id}-`) && v.id.length <= 40);
    assert.doesNotMatch(v.headline + v.intro, BANNED);
    if (/VCE/.test(v.headline)) assert.match(v.headline, /VCE®/);
  }
});
