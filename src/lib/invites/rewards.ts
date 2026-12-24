// Rewards for inviting friends (Nimesh, 24 December 2026): a month of Premium each.
// Pure rules, with tests. The database side is in rewards-service.ts.
// The friend's month starts when they start. The inviter's comes when someone starts paying for the
// friend's Premium (Nimesh, later that day; it was 3 study days). No cash or gifts, only Premium.
import { paysForSelf, stillBilling } from "../billing/rules.ts";

// The switch. While it's false nobody new earns anything, and no screen or page mentions rewards.
// On since Nimesh said yes (24 December 2026).
// Switching it off again keeps every promise already made: friends already counted still count.
export const INVITE_REWARDS: boolean = true;

export const REWARD_DAYS = 30;
export const MAX_REWARDS_PER_YEAR = 5; // for one student, by calendar year
export const REWARD_AI_CENTS = 200; // US cents of AI a month on reward days (paid Premium has more: tiers.ts)

// Does this friend's plan earn the inviter a reward? The first payment has gone through ("active"),
// and none of the payer's money has been given back.
export function friendPays(plan: { status: string; last_refund_at: string | null }): boolean {
  return plan.status === "active" && plan.last_refund_at === null;
}

export type Inviter = {
  year_level: number | null;
  agrees_for_self: boolean;
  self_agreed_at: string | null;
  tier: string;
  hasRewardDays: boolean;
  subscription: { status: string; ending: boolean } | null;
};

// Rewards are only for students of 16 or over. The one thing we know about age is that a student
// agreed for themself, so a student whose parent agreed can invite friends but earns nothing.
export const mayEarn = paysForSelf;

// What the inviter gets now. "wait" means ask again tomorrow: a plan that's ending or has a failed
// payment will either carry on (money off the bill) or stop (days of Premium).
export function rewardFor(i: Inviter): "days" | "credit" | "wait" | "none" {
  if (!mayEarn(i)) return "none";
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
