// When is a topic "Secure"? (CLAUDE.md 1 "Topic progress"). Pure functions.
import { SECURE_DAYS, SECURE_SHARE } from "./config.ts";

// At least SECURE_SHARE of the topic's cards are scheduled SECURE_DAYS+ out.
export function isTopicSecure(cards: { scheduled_days: number }[]): boolean {
  if (cards.length === 0) return false;
  const far = cards.filter((c) => c.scheduled_days >= SECURE_DAYS).length;
  return far / cards.length >= SECURE_SHARE;
}

type ReviewStage = "practising" | "secure";

// The stage a topic in the daily deck should be at, or null if it shouldn't
// change. Topics before the deck (not started, checkpoint not passed) and
// "Explained" topics are left alone.
export function nextDeckStage(
  current: string,
  cards: { scheduled_days: number }[],
): ReviewStage | null {
  if (current !== "checkpoint_passed" && current !== "practising" && current !== "secure") return null;
  const target: ReviewStage = isTopicSecure(cards) ? "secure" : "practising";
  return target === current ? null : target;
}
