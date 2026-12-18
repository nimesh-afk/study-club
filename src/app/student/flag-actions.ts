"use server";

import { requireRole } from "@/lib/auth";
import { FLAGS_PER_DAY, readFlag } from "@/lib/flags/rules";
import { createClient } from "@/lib/supabase/server";

export type FlagResult = { ok: true } | { ok: false; message: string };

// Saves a flag with the student's own session (RLS: only questions they've been shown).
// No revalidatePath: it would re-render the quiz or review underneath (CLAUDE.md 9).
export async function flagQuestion(input: { questionId: string; reason: string; note: string; place: string }): Promise<FlagResult> {
  const profile = await requireRole(["student"]);
  const flag = readFlag(input ?? {});
  if (typeof flag === "string") return { ok: false, message: flag };

  const supabase = await createClient();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("question_flags")
    .select("id", { count: "exact", head: true })
    .eq("student_id", profile.id)
    .gte("created_at", dayAgo);
  if ((count ?? 0) >= FLAGS_PER_DAY) return { ok: false, message: "That's a lot of flags for one day. Please send the rest tomorrow." };

  const { error } = await supabase
    .from("question_flags")
    .insert({ student_id: profile.id, question_id: flag.questionId, reason: flag.reason, note: flag.note, place: flag.place });
  // 23505: this student already has an open flag on this question.
  if (error?.code === "23505") return { ok: false, message: "You've already flagged this one. A mentor will check it." };
  if (error) return { ok: false, message: "It didn't send. Please try again." };
  return { ok: true };
}
