import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { billingMode, formFields, givesAccess, monthlyPrice } from "./rules.ts";
import { fromStripe } from "./signature.ts";

test("real cards can't be charged until real payments are switched on", () => {
  assert.equal(billingMode("sk_live_x", "whsec_x", false), "off");
  assert.equal(billingMode("sk_live_x", "whsec_x", true), "real");
  assert.equal(billingMode("sk_test_x", "whsec_x", false), "test");
});

test("payments are off without both keys", () => {
  assert.equal(billingMode(undefined, "whsec_x", true), "off");
  assert.equal(billingMode("sk_test_x", undefined, true), "off");
  assert.equal(billingMode("nonsense", "whsec_x", true), "off");
});

test("a card being retried keeps access; an ended or unpaid subscription doesn't", () => {
  for (const s of ["active", "trialing", "past_due"]) assert.equal(givesAccess(s), true);
  for (const s of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused", ""]) assert.equal(givesAccess(s), false);
});

test("A$20 for each subject", () => {
  assert.equal(monthlyPrice(1), "A$20");
  assert.equal(monthlyPrice(3), "A$60");
});

test("nested fields are written the way Stripe reads them", () => {
  assert.equal(
    decodeURIComponent(formFields({ mode: "subscription", line_items: [{ quantity: 2, price_data: { currency: "aud" } }] }).toString()),
    "mode=subscription&line_items[0][quantity]=2&line_items[0][price_data][currency]=aud",
  );
});

const NOW = 1_800_000_000_000;
const sign = (body: string, secret: string, t = NOW / 1000) =>
  `t=${t},v1=${createHmac("sha256", secret).update(`${t}.${body}`).digest("hex")}`;

test("only a fresh message signed with our secret is accepted", () => {
  assert.equal(fromStripe("{}", sign("{}", "whsec_a"), "whsec_a", NOW), true);
  assert.equal(fromStripe("{}", sign("{}", "whsec_b"), "whsec_a", NOW), false);
  assert.equal(fromStripe('{"x":1}', sign("{}", "whsec_a"), "whsec_a", NOW), false);
  assert.equal(fromStripe("{}", sign("{}", "whsec_a", NOW / 1000 - 301), "whsec_a", NOW), false);
  for (const bad of [null, "", "t=,v1=", "v1=abc", `t=${NOW / 1000},v1=zz`]) assert.equal(fromStripe("{}", bad, "whsec_a", NOW), false);
});

test("a second signature is checked too (Stripe sends two while a secret is changed)", () => {
  const [t, good] = sign("{}", "whsec_a").split(",");
  assert.equal(fromStripe("{}", `${t},v1=${"0".repeat(64)},${good}`, "whsec_a", NOW), true);
});
