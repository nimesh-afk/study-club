import { test } from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import {
  COVERED,
  GRACE_DAYS,
  HANDLED_EVENTS,
  PAYMENTS_FROM,
  billingMode,
  chargeIdOf,
  customerIdOf,
  formFields,
  givesAccess,
  mayPay,
  price,
  priceMatches,
  stillBilling,
  subjectOnFree,
  subscriptionIdOf,
} from "./rules.ts";
import { fromStripe } from "./signature.ts";

const P = "price_123";

test("real cards can't be charged until real payments are switched on", () => {
  assert.equal(billingMode("sk_live_x", "whsec_x", P, false), "off");
  assert.equal(billingMode("sk_live_x", "whsec_x", P, true, PAYMENTS_FROM), "real");
  assert.equal(billingMode("sk_test_x", "whsec_x", P, false), "test");
});

test("payments are off without all three settings", () => {
  assert.equal(billingMode(undefined, "whsec_x", P, true), "off");
  assert.equal(billingMode("sk_test_x", undefined, P, true), "off");
  assert.equal(billingMode("sk_test_x", "whsec_x", undefined, true), "off");
  assert.equal(billingMode("sk_test_x", "whsec_x", "prod_123", true), "off");
  assert.equal(billingMode("nonsense", "whsec_x", P, true), "off");
});

const NOW_D = new Date("2027-02-10T00:00:00Z");
const daysAgo = (d: number) => new Date(NOW_D.getTime() - d * 86_400_000).toISOString();

test("Premium while paid; ended or unpaid is Free", () => {
  for (const s of ["active", "trialing"]) assert.equal(givesAccess(s, null, NOW_D), true);
  for (const s of ["canceled", "unpaid", "incomplete", "incomplete_expired", "paused", ""]) assert.equal(givesAccess(s, null, NOW_D), false);
});

test("a failed card keeps Premium for a short grace, then Free", () => {
  assert.equal(givesAccess("past_due", null, NOW_D), true);
  assert.equal(givesAccess("past_due", daysAgo(1), NOW_D), true);
  assert.equal(givesAccess("past_due", daysAgo(GRACE_DAYS - 0.01), NOW_D), true);
  assert.equal(givesAccess("past_due", daysAgo(GRACE_DAYS), NOW_D), false);
  assert.equal(givesAccess("past_due", daysAgo(30), NOW_D), false);
});

test("an unpaid subscription is still stopped before an account is deleted", () => {
  for (const s of ["active", "trialing", "past_due", "unpaid"]) assert.equal(stillBilling(s), true);
  for (const s of ["canceled", "incomplete_expired"]) assert.equal(stillBilling(s), false);
});

test("A$20 a month per student, whatever the subjects", () => {
  assert.equal(price(), "A$20");
  assert.equal(priceMatches({ active: true, currency: "aud", unit_amount: 2000, recurring: { interval: "month" }, tax_behavior: "inclusive" }), true);
  assert.equal(priceMatches({ active: true, currency: "usd", unit_amount: 2000, recurring: { interval: "month" }, tax_behavior: "inclusive" }), false);
  assert.equal(priceMatches({ active: true, currency: "aud", unit_amount: 4000, recurring: { interval: "month" }, tax_behavior: "inclusive" }), false);
  assert.equal(priceMatches({ active: true, currency: "aud", unit_amount: 2000, recurring: { interval: "year" }, tax_behavior: "inclusive" }), false);
  assert.equal(priceMatches({ active: false, currency: "aud", unit_amount: 2000, recurring: { interval: "month" }, tax_behavior: "inclusive" }), false);
});

test("Premium covers the five VCE Units 3/4 subjects, and only Units 3/4", () => {
  assert.deepEqual([...COVERED].sort(), ["BIOL34", "CHEM34", "GENM34", "METH34", "PSYC34"]);
  for (const code of COVERED) assert.match(code, /34$/);
});

const student = (year: number | null, self: boolean, agreed: boolean) => ({
  id: "s1", year_level: year, agrees_for_self: self, self_agreed_at: agreed ? "2027-01-01T00:00:00Z" : null,
});

test("a linked parent can pay; an unlinked one can't", () => {
  assert.equal(mayPay({ id: "p1", role: "parent" }, student(9, false, false), ["p1"]), true);
  assert.equal(mayPay({ id: "p2", role: "parent" }, student(9, false, false), ["p1"]), false);
});

test("a student pays only for themself, only at 16+ having agreed for themself", () => {
  assert.equal(mayPay({ id: "s1", role: "student" }, student(12, true, true), []), true);
  assert.equal(mayPay({ id: "s1", role: "student" }, student(12, true, false), []), false);
  assert.equal(mayPay({ id: "s1", role: "student" }, student(12, false, false), []), false);
  assert.equal(mayPay({ id: "s1", role: "student" }, student(9, true, true), []), false);
  assert.equal(mayPay({ id: "s1", role: "student" }, student(null, true, true), []), false);
  assert.equal(mayPay({ id: "s2", role: "student" }, student(12, true, true), []), false);
});

test("mentors and admins never pay", () => {
  for (const role of ["mentor", "admin"]) assert.equal(mayPay({ id: "m", role }, student(12, true, true), ["m"]), false);
});

test("when Premium ends, the Free subject is the one they had before paying", () => {
  const subjects = [{ id: "c", name: "Chemistry" }, { id: "b", name: "Biology" }];
  assert.equal(subjectOnFree(subjects, "c"), "c");
  assert.equal(subjectOnFree(subjects, "gone"), "b");
  assert.equal(subjectOnFree(subjects, null), "b");
  assert.equal(subjectOnFree([], "c"), null);
});

test("each event is matched to its subscription", () => {
  assert.equal(subscriptionIdOf("customer.subscription.updated", { id: "sub_1" }), "sub_1");
  assert.equal(subscriptionIdOf("checkout.session.completed", { id: "cs_1", subscription: "sub_1" }), "sub_1");
  assert.equal(subscriptionIdOf("invoice.paid", { id: "in_1", parent: { subscription_details: { subscription: "sub_1" } } }), "sub_1");
  assert.equal(subscriptionIdOf("invoice.payment_failed", { id: "in_1", subscription: "sub_2" }), "sub_2");
  assert.equal(subscriptionIdOf("invoice.paid", { id: "in_1", parent: null }), null);
  assert.equal(subscriptionIdOf("charge.refunded", { id: "ch_1", customer: "cus_1" }), null);
  assert.equal(customerIdOf({ id: "ch_1", customer: "cus_1" }), "cus_1");
  assert.equal(customerIdOf({ id: "ch_1", customer: { id: "cus_2" } }), "cus_2");
});

test("we listen for exactly the events job A names, checkout, disputes and fraud warnings", () => {
  assert.deepEqual([...HANDLED_EVENTS].sort(), [
    "charge.dispute.created",
    "charge.refunded",
    "checkout.session.completed",
    "customer.subscription.created",
    "customer.subscription.deleted",
    "customer.subscription.updated",
    "invoice.paid",
    "invoice.payment_failed",
    "radar.early_fraud_warning.created",
  ]);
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

test("no real payments before GST registration on 1 January 2027, Melbourne time", () => {
  const live = (now: string) => billingMode("sk_live_x", "whsec_x", P, true, new Date(now));
  assert.equal(live("2026-12-31T23:59:59+11:00"), "off");
  assert.equal(live("2027-01-01T00:00:00+11:00"), "real");
  assert.equal(billingMode("sk_test_x", "whsec_x", P, false, new Date("2026-12-24T00:00:00Z")), "test");
});

test("a price that adds GST on top of A$20, or doesn't say, is refused", () => {
  const p = { active: true, currency: "aud", unit_amount: 2000, recurring: { interval: "month" } };
  for (const tax_behavior of ["exclusive", "unspecified", null, undefined]) assert.equal(priceMatches({ ...p, tax_behavior }), false);
});

test("a dispute or fraud warning is matched through its charge", () => {
  assert.equal(chargeIdOf({ id: "dp_1", charge: "ch_1" }), "ch_1");
  assert.equal(chargeIdOf({ id: "issfr_1", charge: { id: "ch_2" } }), "ch_2");
  assert.equal(subscriptionIdOf("charge.dispute.created", { id: "dp_1", charge: "ch_1" }), null);
});
