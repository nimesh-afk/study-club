// Server-only: checks one written answer in the daily review with the AI.
// The caller must have checked the student (requireRole). What the student wrote
// is sent to the AI and then forgotten: it isn't saved or logged anywhere.
import { createAdminClient } from "@/lib/supabase/admin";
import { askClaudeJson, AiAnswerError } from "@/lib/ai/client";
import { AiPausedError } from "@/lib/ai/budget";
import {
  CHECK_REVIEW_INSTRUCTIONS,
  REVIEW_CHECK_SCHEMA,
  buildReviewCheckPrompt,
  type ReviewCheckReply,
} from "@/lib/ai/prompts/check-review";
import { matchCoverage } from "@/lib/notes/decide";
import { writtenInQueue, type Revealed } from "@/lib/srs/service";
import {
  AI_CHECK_PURPOSE,
  DAILY_AI_CHECKS,
  pointsToCheck,
  suggestRating,
  tidyComment,
  tidyMistakes,
  type AnswerCheck,
} from "./rules";

type Admin = ReturnType<typeof createAdminClient>;

export type CheckResult =
  // check is null when the answer raised a concern: the page shows help instead.
  | { ok: true; check: AnswerCheck | null; revealed: Revealed }
  | { ok: false; why: "stale" | "limit" | "paused" | "failed" };

export async function checkReviewAnswer(input: {
  admin: Admin;
  studentId: string;
  cardId: string;
  reps: number;
  text: string;
}): Promise<CheckResult> {
  const { admin, studentId, cardId, reps, text } = input;
  const found = await writtenInQueue(admin, studentId, cardId, reps);
  if (!found) return { ok: false, why: "stale" };

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await admin
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", studentId)
    .eq("purpose", AI_CHECK_PURPOSE)
    .gte("created_at", since);
  if (countError) return { ok: false, why: "failed" };
  if ((count ?? 0) >= DAILY_AI_CHECKS) return { ok: false, why: "limit" };

  const points = pointsToCheck(found.answer);
  if (points.length === 0) return { ok: false, why: "failed" };

  let reply: ReviewCheckReply | null = null;
  try {
    reply = await askClaudeJson<ReviewCheckReply>(
      {
        purpose: AI_CHECK_PURPOSE,
        tier: "main",
        use: "feedback",
        user: { id: studentId, role: "student" },
        instructions: CHECK_REVIEW_INSTRUCTIONS,
        prompt: buildReviewCheckPrompt({
          context: found.context,
          stem: found.stem,
          hasFigure: found.hasFigure,
          modelAnswer: found.answer.model_answer ?? "",
          points,
          response: text,
        }),
        maxTokens: 2000,
      },
      REVIEW_CHECK_SCHEMA,
    );
  } catch (error) {
    // The AI declined to read it: that can be a sign of distress, so an adult
    // should look ("if unsure, flag"). Anything else: the student can try again.
    if (!(error instanceof AiAnswerError && error.declined)) {
      // Log only that it failed, never the text (CLAUDE.md 6.1).
      if (!(error instanceof AiPausedError) && !(error instanceof AiAnswerError)) console.error("review check failed");
      return { ok: false, why: error instanceof AiPausedError ? "paused" : "failed" };
    }
  }

  if (!reply || reply.concern) {
    const { error } = await admin.from("safety_flags").insert({
      student_id: studentId,
      source: "review",
      source_id: cardId,
      reason:
        "Something written in the daily review may show distress. Please check in with the student. (Daily review answers aren't saved, so there is nothing to read.)",
    });
    if (error) console.error("safety flag insert failed", error.code);
    return { ok: true, check: null, revealed: found.revealed };
  }

  const items = matchCoverage(points, reply.points);
  const mistakes = tidyMistakes(reply.mistakes);
  return {
    ok: true,
    revealed: found.revealed,
    check: {
      points: items,
      mistakes,
      feedback: tidyComment(reply.feedback),
      explanation: tidyComment(reply.explanation),
      suggested: suggestRating(items, mistakes),
    },
  };
}
