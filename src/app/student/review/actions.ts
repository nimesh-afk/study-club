"use server";

import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { isReviewRating } from "@/lib/srs/scheduler";
import { cleanMs } from "@/lib/ratings/times";
import { recordReview, revealWritten, type Revealed, type ReviewOutcome } from "@/lib/srs/service";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type ActionResult<T> = { ok: true; value: T } | { ok: false; message: string };

const STALE = "This card has already been answered. Loading the next one…";

// Don't call revalidatePath in these actions: it re-renders the review page at
// once, so the next card replaces this one before the student sees the result.
// The card moves on itself (router.refresh) when the student presses "Next card".

// MCQ and numeric: the app marks the answer and schedules the card.
export async function answerCard(
  cardId: string,
  reps: number,
  response: string,
  ms: number | null,
): Promise<ActionResult<ReviewOutcome>> {
  const profile = await requireRole(["student"]);
  if (!UUID.test(cardId) || !Number.isInteger(reps)) return { ok: false, message: STALE };
  const outcome = await recordReview({
    admin: createAdminClient(),
    studentId: profile.id,
    cardId,
    reps,
    response: String(response ?? ""),
    ms: cleanMs(ms),
  });
  if (!outcome) return { ok: false, message: STALE };
  return { ok: true, value: outcome };
}

// Written answers, part 1: show the model answer (nothing is saved).
export async function showAnswer(cardId: string, reps: number): Promise<ActionResult<Revealed>> {
  const profile = await requireRole(["student"]);
  if (!UUID.test(cardId) || !Number.isInteger(reps)) return { ok: false, message: STALE };
  const revealed = await revealWritten(createAdminClient(), profile.id, cardId, reps);
  if (!revealed) return { ok: false, message: STALE };
  return { ok: true, value: revealed };
}

// Written answers, part 2: the student's own rating schedules the card.
export async function rateCard(
  cardId: string,
  reps: number,
  rating: string,
  ms: number | null,
): Promise<ActionResult<ReviewOutcome>> {
  const profile = await requireRole(["student"]);
  if (!UUID.test(cardId) || !Number.isInteger(reps) || !isReviewRating(rating)) return { ok: false, message: STALE };
  const outcome = await recordReview({ admin: createAdminClient(), studentId: profile.id, cardId, reps, rating, ms: cleanMs(ms) });
  if (!outcome) return { ok: false, message: STALE };
  return { ok: true, value: outcome };
}
