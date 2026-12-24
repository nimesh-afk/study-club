import assert from "node:assert/strict";
import { test } from "node:test";
import { friendPays, hasStudiedEnough, rewardFor, subjectToKeep, type Inviter } from "./rewards.ts";

const START = "2027-02-01T00:00:00Z";

const day = (n: number, hour = 1) => new Date(Date.parse(START) + (n * 24 + hour) * 3_600_000).toISOString();

test("a friend counts once they've studied on 5 different days", () => {
  assert.equal(hasStudiedEnough([day(0), day(3), day(9), day(20), day(29)], START), true);
  assert.equal(hasStudiedEnough([day(0), day(3), day(9), day(20)], START), false);
  assert.equal(hasStudiedEnough([day(0), day(0, 2), day(0, 3), day(1), day(2)], START), false);
});

test("only study in the friend's first 30 days counts", () => {
  assert.equal(hasStudiedEnough([day(0), day(3), day(9), day(20), day(30)], START), false);
  assert.equal(hasStudiedEnough([day(-1), day(3), day(9), day(20), day(29)], START), false);
});

test("a friend counts once a payment has gone through and wasn't refunded", () => {
  assert.equal(friendPays({ status: "active", last_refund_at: null }), true);
  assert.equal(friendPays({ status: "incomplete", last_refund_at: null }), false);
  assert.equal(friendPays({ status: "past_due", last_refund_at: null }), false);
  assert.equal(friendPays({ status: "canceled", last_refund_at: null }), false);
  assert.equal(friendPays({ status: "active", last_refund_at: START }), false);
});

const inviter: Inviter = { tier: "free", hasRewardDays: false, subscription: null };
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

test("the subject studied most is kept, then the first by name", () => {
  const list = [{ id: "c", name: "Chemistry" }, { id: "b", name: "Biology" }];
  assert.equal(subjectToKeep(list, ["c", "b", "c"]), "c");
  assert.equal(subjectToKeep(list, []), "b");
  assert.equal(subjectToKeep([], ["c"]), null);
});
