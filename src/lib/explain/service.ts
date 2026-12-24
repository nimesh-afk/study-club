// Server-only jobs for "Teach this topic" (docs/FEYNMAN.md, part 1).
// Results decide the "Explained" stage, so they're written with the admin
// client after the caller has been checked (students can only read them).
import { createAdminClient } from "@/lib/supabase/admin";
import { askClaudeJson, AiAnswerError } from "@/lib/ai/client";
import { AiPausedError } from "@/lib/ai/budget";
import {
  CHECK_EXPLANATION_INSTRUCTIONS,
  EXPLANATION_SCHEMA,
  buildExplanationPrompt,
  type ExplanationCheck,
} from "@/lib/ai/prompts/check-explanation";
import { matchCoverage, type CoverageItem } from "@/lib/notes/decide";
import { explanationPasses, textCutoff, tidyFeedback, type ExplainFeedback } from "./rules";

type Admin = ReturnType<typeof createAdminClient>;

export type ExplanationRow = {
  id: string;
  body: string | null;
  feedback: ExplainFeedback | null;
  key_points: CoverageItem[] | null;
  passed: boolean;
  created_at: string;
};
export const EXPLANATION_COLUMNS = "id, body, feedback, key_points, passed, created_at";

// Checks one explanation, saves it, raises a safety flag if needed, and moves
// a Secure topic to "explained" on a pass.
export async function checkExplanation(input: {
  admin: Admin;
  studentId: string;
  topic: { id: string; title: string; keyPoints: string[] };
  text: string;
}): Promise<{ ok: true; id: string; concern: boolean } | { ok: false; paused: boolean }> {
  const { admin, studentId, topic, text } = input;

  let reply: ExplanationCheck | null = null;
  try {
    reply = await askClaudeJson<ExplanationCheck>(
      {
        purpose: "check_explanation",
        tier: "main",
        use: "feedback",
        user: { id: studentId, role: "student" },
        instructions: CHECK_EXPLANATION_INSTRUCTIONS,
        prompt: buildExplanationPrompt(topic, text),
        maxTokens: 3000,
      },
      EXPLANATION_SCHEMA,
    );
  } catch (error) {
    // The AI declined to read it: that can be a sign of distress, so an adult
    // should look ("if unsure, flag"). Anything else: the student tries again.
    if (!(error instanceof AiAnswerError && error.declined)) {
      // Log only that it failed, never the text (CLAUDE.md 6.1).
      if (!(error instanceof AiPausedError) && !(error instanceof AiAnswerError))
        console.error("explanation check failed");
      return { ok: false, paused: error instanceof AiPausedError };
    }
  }

  const feedback = reply && tidyFeedback(reply);
  const items = reply && matchCoverage(topic.keyPoints, reply.key_points);
  const concern = reply?.concern ?? true;
  const passed = Boolean(items && feedback && explanationPasses(items, feedback.mistakes));

  const { data: saved, error: saveError } = await admin
    .from("explanations")
    .insert({ student_id: studentId, objective_id: topic.id, body: text, feedback, key_points: items, passed })
    .select("id")
    .single();

  // Raised even if saving failed, so the flag is never lost.
  if (concern) {
    const { error } = await admin.from("safety_flags").insert({
      student_id: studentId,
      source: "explain",
      source_id: saved?.id ?? null,
      reason: "Something written while explaining a topic may show distress. Please check in with the student.",
    });
    if (error) console.error("safety flag insert failed", error.code);
  }
  if (saveError || !saved) return { ok: false, paused: false };

  if (passed) {
    // Only from "secure", so a topic can't skip a stage.
    await admin
      .from("topic_progress")
      .update({ stage: "explained" })
      .eq("student_id", studentId)
      .eq("objective_id", topic.id)
      .eq("stage", "secure");
  }
  return { ok: true, id: saved.id as string, concern };
}

// Deletes what students wrote (and the AI's comments, which can quote it) after
// 30 days. The result for each key point stays. Runs every day by itself
// (/api/clean-up) and whenever someone opens an explanations page.
export async function deleteOldExplanationText(admin: Admin): Promise<boolean> {
  const now = new Date();
  const { error } = await admin
    .from("explanations")
    .update({ body: null, feedback: null, text_deleted_at: now.toISOString() })
    .is("text_deleted_at", null)
    .lt("created_at", textCutoff(now).toISOString());
  if (error) console.error("explanations clean-up failed", error.code);
  return !error;
}
