// When is a topic "Secure"? (CLAUDE.md 1 "Topic progress"). Pure functions.
// Give them only cards the student can still be shown (not retired questions).
import { SECURE_DAYS, SECURE_GRACE_DAYS, SECURE_SHARE } from "./config.ts";

export type SecureCard = { scheduled_days: number; due: string };

// Scheduled SECURE_DAYS+ out, and not left unreviewed long past its due date.
function isCardSecure(card: SecureCard, now: Date): boolean {
  const overdueDays = (now.getTime() - new Date(card.due).getTime()) / (24 * 60 * 60 * 1000);
  return card.scheduled_days >= SECURE_DAYS && overdueDays <= SECURE_GRACE_DAYS;
}

// At least SECURE_SHARE of the topic's cards are secure.
export function isTopicSecure(cards: SecureCard[], now: Date): boolean {
  if (cards.length === 0) return false;
  return cards.filter((c) => isCardSecure(c, now)).length / cards.length >= SECURE_SHARE;
}

type ReviewStage = "practising" | "secure";

// The stage a topic in the daily deck should be at, or null if it shouldn't
// change. Topics before the deck (not started, checkpoint not passed) and
// "Explained" topics are left alone.
export function nextDeckStage(current: string, cards: SecureCard[], now: Date): ReviewStage | null {
  if (current !== "checkpoint_passed" && current !== "practising" && current !== "secure") return null;
  const target: ReviewStage = isTopicSecure(cards, now) ? "secure" : "practising";
  return target === current ? null : target;
}
