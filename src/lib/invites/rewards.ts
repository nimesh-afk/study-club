// Rewards for inviting friends (Nimesh, 24 December 2026).
// Pure rules, with tests. The database side is in rewards-service.ts.
// The friend gets 30 days of Premium when they start, then Free. The inviter can earn two rewards for
// each friend: 7 days when the friend has studied on 5 different days in those 30, and 30 days when
// someone starts paying for the friend's Premium. A student of any age can earn them. No cash or gifts, only Premium.
import { PRICE_CENTS, stillBilling } from "../billing/rules.ts";
import { melbourneDate } from "../progress/plan.ts";

// The switch. While it's false nobody new earns anything, and no screen or page mentions rewards.
// On since Nimesh said yes (24 December 2026).
// Switching it off again keeps every promise already made: friends already counted still count.
export const INVITE_REWARDS: boolean = true;

export const REWARD_DAYS = 30; // the friend's own days, from when they start
export const STUDY_DAYS_NEEDED = 5; // different days, in the friend's first REWARD_DAYS days
export const MAX_REWARDS_PER_YEAR = 20; // for one student, by calendar year, both kinds together

// What the inviter gets: days of Premium, or money off the next bill if someone pays for their plan.
export type RewardKind = "study" | "paid";
export const REWARDS: Record<RewardKind, { days: number; creditCents: number }> = {
  study: { days: 7, creditCents: 500 }, // 7 of a month's 30 days is A$4.67, rounded up
  paid: { days: 30, creditCents: PRICE_CENTS },
};
export const REWARD_AI_CENTS = 200; // US cents of AI a month on reward days (paid Premium has more: tiers.ts)

const DAY_MS = 86_400_000;

// Has the friend studied on enough different days (Melbourne) since they started?
export function hasStudiedEnough(studiedAt: string[], startedAt: string): boolean {
  const start = Date.parse(startedAt);
  const inTime = studiedAt.filter((at) => Date.parse(at) >= start && Date.parse(at) < start + REWARD_DAYS * DAY_MS);
  return new Set(inTime.map((at) => melbourneDate(new Date(at)))).size >= STUDY_DAYS_NEEDED;
}

// Does this friend's plan earn the inviter a reward? The first payment has gone through ("active"),
// and none of the payer's money has been given back.
export function friendPays(plan: { status: string; last_refund_at: string | null }): boolean {
  return plan.status === "active" && plan.last_refund_at === null;
}

export type Inviter = {
  tier: string;
  hasRewardDays: boolean;
  subscription: { status: string; ending: boolean } | null;
};

// What the inviter gets now. "wait" means ask again tomorrow: a plan that's ending or has a failed
// payment will either carry on (money off the bill) or stop (days of Premium).
export function rewardFor(i: Inviter): "days" | "credit" | "wait" | "none" {
  if (i.subscription && stillBilling(i.subscription.status))
    return i.subscription.status === "active" && !i.subscription.ending ? "credit" : "wait";
  if (i.tier === "free" || i.hasRewardDays) return "days";
  return "none"; // Premium or Mentor from the club: they have everything already
}

// The subject to keep when the days run out: the one they've studied most, or the first by name.
export function subjectToKeep(enrolled: { id: string; name: string }[], studied: string[]): string | null {
  const times = (id: string) => studied.filter((s) => s === id).length;
  return [...enrolled].sort((a, b) => times(b.id) - times(a.id) || a.name.localeCompare(b.name))[0]?.id ?? null;
}
