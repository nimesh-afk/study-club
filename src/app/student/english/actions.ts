"use server";

import { requireRole } from "@/lib/auth";
import { AI_PAUSED_MESSAGE } from "@/lib/ai/budget";
import { DAILY_FEEDBACK, ENGLISH_OPEN, MAX_WORDS, pieceProblem, type WritingFeedback } from "@/lib/english/rules";
import { argumentFeedback } from "@/lib/english/service";
import { findText } from "@/lib/english/texts";
import { createAdminClient } from "@/lib/supabase/admin";
import { TIER_RULES } from "@/lib/tiers";

export type FeedbackState =
  | { ok: true; feedback: WritingFeedback | null } // null: the page shows where to get help
  | { ok: false; message: string };

// Premium: AI feedback on an argument analysis. Nothing the student wrote is saved.
export async function getFeedback(textId: string, analysis: string): Promise<FeedbackState> {
  const profile = await requireRole(["student"]);
  const text = findText(String(textId));
  if (!ENGLISH_OPEN || !text || text.status !== "approved") return { ok: false, message: "This piece isn't available." };
  // Premium's AI features (the same tiers as "Check with AI").
  if (!TIER_RULES[profile.tier].aiReview) return { ok: false, message: "Feedback on writing isn't part of your plan." };
  const piece = String(analysis ?? "").slice(0, MAX_WORDS * 12);
  const problem = pieceProblem(piece);
  if (problem) return { ok: false, message: problem };

  const result = await argumentFeedback({ admin: createAdminClient(), studentId: profile.id, text, analysis: piece });
  if (result.ok) return result;
  const messages = {
    limit: `You've had feedback on ${DAILY_FEEDBACK} pieces today. Keep your writing, and try again tomorrow.`,
    paused: AI_PAUSED_MESSAGE,
    failed: "The AI couldn't read that just now. Keep your writing (copy it somewhere safe) and try again.",
  };
  return { ok: false, message: messages[result.why] };
}
