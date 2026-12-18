"use server";

import { headers } from "next/headers";
import { requireRole } from "@/lib/auth";
import { FEEDBACK_PER_DAY, areaFromPath, deviceName, feedbackProblem, readPage, readSpot } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";

export type FeedbackResult = { ok: true } | { ok: false; message: string };

// Saves a suggestion with the sender's own session (RLS: only as themselves).
// No revalidatePath here: it would re-render the page underneath, and the daily review
// would lose the result on screen (CLAUDE.md 9).
export async function sendFeedback(input: { body: string; page: string; spot: unknown; touch: boolean }): Promise<FeedbackResult> {
  const profile = await requireRole(["student", "parent", "mentor", "admin"]);
  const body = String(input?.body ?? "").trim();
  const problem = feedbackProblem(body);
  if (problem) return { ok: false, message: problem };

  const supabase = await createClient();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("app_feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .gte("created_at", dayAgo);
  if (profile.role !== "admin" && (count ?? 0) >= FEEDBACK_PER_DAY)
    return { ok: false, message: "That's a lot of ideas for one day. Please send the rest tomorrow." };

  const page = readPage(input.page);
  const { error } = await supabase.from("app_feedback").insert({
    user_id: profile.id,
    area: areaFromPath(profile.role, page ?? ""),
    body,
    page,
    spot: readSpot(input.spot),
    device: deviceName((await headers()).get("user-agent") ?? "", input.touch === true),
  });
  if (error) return { ok: false, message: "It didn't send. Your suggestion is still here: please try again." };
  return { ok: true };
}
