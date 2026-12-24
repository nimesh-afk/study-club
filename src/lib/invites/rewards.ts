// Rewards for inviting friends (Nimesh, 24 December 2026): a month of Premium each.
// Pure rules, with tests. The database side is in rewards-service.ts.
// The friend's month starts when they start. The inviter's comes once the friend has studied on
// 3 different days, so a sign-up nobody uses earns nothing. Only ever study time: no cash or gifts.
import { paysForSelf, stillBilling } from "../billing/rules.ts";
import { melbourneDate } from "../progress/plan.ts";

// The switch. While it's false nobody new earns anything, and no screen or page mentions rewards.
// Switch it on only with Nimesh's yes to the privacy, terms and join page wording.
// Switching it off again keeps every promise already made: friends already counted still count.
export const INVITE_REWARDS: boolean = false;

export const REWARD_DAYS = 30;
export const STUDY_DAYS_NEEDED = 3; // different days, in the friend's first REWARD_DAYS days
export const MAX_REWARDS_PER_YEAR = 5; // for one student, by calendar year
export const REWARD_AI_CENTS = 200; // US cents of AI a month on reward days (paid Premium has more: tiers.ts)

const DAY_MS = 86_400_000;

// Has the friend studied on enough different days (Melbourne) since they started?
export function hasStudiedEnough(studiedAt: string[], startedAt: string): boolean {
  const start = Date.parse(startedAt);
  const inTime = studiedAt.filter((at) => Date.parse(at) >= start && Date.parse(at) < start + REWARD_DAYS * DAY_MS);
  return new Set(inTime.map((at) => melbourneDate(new Date(at)))).size >= STUDY_DAYS_NEEDED;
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
