import assert from "node:assert/strict";
import { test } from "node:test";
import { hasStudiedEnough, rewardFor, subjectToKeep, type Inviter } from "./rewards.ts";

const START = "2027-02-01T00:00:00Z"; // 11 am in Melbourne

test("three different Melbourne days are needed", () => {
  assert.equal(hasStudiedEnough(["2027-02-01T01:00:00Z", "2027-02-01T02:00:00Z", "2027-02-02T01:00:00Z"], START), false);
  assert.equal(hasStudiedEnough(["2027-02-01T01:00:00Z", "2027-02-02T01:00:00Z", "2027-02-09T01:00:00Z"], START), true);
  // 12:30 and 13:30 UTC are the same UTC day, but either side of midnight in Melbourne.
  assert.equal(hasStudiedEnough(["2027-02-02T12:30:00Z", "2027-02-02T13:30:00Z", "2027-02-04T01:00:00Z"], START), true);
});

test("only the friend's first 30 days count", () => {
  const two = ["2027-02-02T01:00:00Z", "2027-02-03T01:00:00Z"];
  assert.equal(hasStudiedEnough([...two, "2027-03-02T23:00:00Z"], START), true);
  assert.equal(hasStudiedEnough([...two, "2027-03-03T01:00:00Z"], START), false);
  assert.equal(hasStudiedEnough([...two, "2027-01-31T23:00:00Z"], START), false);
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
