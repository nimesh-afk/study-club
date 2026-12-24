import assert from "node:assert/strict";
import { test } from "node:test";
import { friendPays, rewardFor, subjectToKeep, type Inviter } from "./rewards.ts";

const START = "2027-02-01T00:00:00Z";

test("a friend counts once a payment has gone through and wasn't refunded", () => {
  assert.equal(friendPays({ status: "active", last_refund_at: null }), true);
  assert.equal(friendPays({ status: "incomplete", last_refund_at: null }), false);
  assert.equal(friendPays({ status: "past_due", last_refund_at: null }), false);
  assert.equal(friendPays({ status: "canceled", last_refund_at: null }), false);
  assert.equal(friendPays({ status: "active", last_refund_at: START }), false);
});

const inviter: Inviter = { year_level: 12, agrees_for_self: true, self_agreed_at: START, tier: "free", hasRewardDays: false, subscription: null };
const paying = (status: string, ending = false) => ({ ...inviter, tier: "premium", subscription: { status, ending } });

test("what the inviter gets depends on their plan", () => {
  assert.equal(rewardFor(inviter), "days");
  assert.equal(rewardFor({ ...inviter, tier: "premium", hasRewardDays: true }), "days");
  assert.equal(rewardFor({ ...inviter, tier: "premium" }), "none");
  assert.equal(rewardFor({ ...inviter, tier: "mentor" }), "none");
  assert.equal(rewardFor(paying("active")), "credit");
  assert.equal(rewardFor(paying("active", true)), "wait");
  assert.equal(rewardFor(paying("past_due")), "wait");
  assert.equal(rewardFor({ ...paying("canceled"), tier: "free" }), "days");
});

test("a student who didn't agree for themself earns nothing", () => {
  assert.equal(rewardFor({ ...inviter, agrees_for_self: false }), "none");
  assert.equal(rewardFor({ ...inviter, self_agreed_at: null }), "none");
});

test("the subject studied most is kept, then the first by name", () => {
  const list = [{ id: "c", name: "Chemistry" }, { id: "b", name: "Biology" }];
  assert.equal(subjectToKeep(list, ["c", "b", "c"]), "c");
  assert.equal(subjectToKeep(list, []), "b");
  assert.equal(subjectToKeep([], ["c"]), null);
});
