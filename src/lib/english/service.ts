// Server-only: feedback on one argument analysis (roadmap job C). The caller must have checked the
// student (requireRole) and their tier. What the student wrote is sent to the AI and then
// forgotten: it isn't saved or logged anywhere (saving drafts needs new privacy wording).
import { createAdminClient } from "@/lib/supabase/admin";
import { AiAnswerError, askClaudeJson } from "@/lib/ai/client";
import { AiPausedError } from "@/lib/ai/budget";
import {
  ARGUMENT_FEEDBACK_INSTRUCTIONS,
  ARGUMENT_FEEDBACK_SCHEMA,
  buildArgumentFeedbackPrompt,
  type ArgumentFeedbackReply,
} from "@/lib/ai/prompts/argument-feedback";
import { DAILY_FEEDBACK, FEEDBACK_PURPOSE, tidyFeedback, type WritingFeedback } from "./rules";
import type { PersuasiveText } from "./texts";

type Admin = ReturnType<typeof createAdminClient>;

export type FeedbackResult =
  // feedback is null when the writing raised a concern: the page shows help instead.
  | { ok: true; feedback: WritingFeedback | null }
  | { ok: false; why: "limit" | "paused" | "failed" };

export async function argumentFeedback(input: { admin: Admin; studentId: string; text: PersuasiveText; analysis: string }): Promise<FeedbackResult> {
  const { admin, studentId, text, analysis } = input;

  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count, error: countError } = await admin
    .from("ai_usage")
    .select("id", { count: "exact", head: true })
    .eq("user_id", studentId)
    .eq("purpose", FEEDBACK_PURPOSE)
    .gte("created_at", since);
  if (countError) return { ok: false, why: "failed" };
  if ((count ?? 0) >= DAILY_FEEDBACK) return { ok: false, why: "limit" };

  let reply: ArgumentFeedbackReply | null = null;
  try {
    reply = await askClaudeJson<ArgumentFeedbackReply>(
      {
        purpose: FEEDBACK_PURPOSE, // logged in ai_usage with its cost by client.ts
        tier: "main",
        use: "feedback",
        user: { id: studentId, role: "student" },
        instructions: ARGUMENT_FEEDBACK_INSTRUCTIONS,
        prompt: buildArgumentFeedbackPrompt({ ...text, analysis }),
        maxTokens: 2500,
      },
      ARGUMENT_FEEDBACK_SCHEMA,
    );
  } catch (error) {
    // The AI declined to read it: that can be a sign of distress, so an adult should look
    // ("if unsure, flag"). Anything else: the student can try again.
    if (!(error instanceof AiAnswerError && error.declined)) {
      // Log only that it failed, never the text (CLAUDE.md 6.1).
      if (!(error instanceof AiPausedError) && !(error instanceof AiAnswerError)) console.error("argument feedback failed");
      return { ok: false, why: error instanceof AiPausedError ? "paused" : "failed" };
    }
  }

  if (!reply || reply.concern) {
    const { error } = await admin.from("safety_flags").insert({
      student_id: studentId,
      source: "writing",
      source_id: null,
      reason: "Something written in English practice may show distress. Please check in with the student. (The writing isn't saved, so there is nothing to read.)",
    });
    if (error) console.error("safety flag insert failed", error.code);
    return { ok: true, feedback: null };
  }
  return { ok: true, feedback: tidyFeedback(reply) };
}
