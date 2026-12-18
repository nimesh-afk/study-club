"use server";

import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { FEEDBACK_PER_DAY, feedbackProblem } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";

export type FeedbackState = { message: string; sent: boolean };

// Saves a suggestion with the sender's own session (RLS: only as themselves).
export async function sendFeedback(_previous: FeedbackState, formData: FormData): Promise<FeedbackState> {
  const profile = await requireRole(["student", "parent", "mentor"]);
  const area = String(formData.get("area") ?? "");
  const body = String(formData.get("body") ?? "").trim();
  const problem = feedbackProblem(profile.role, area, body);
  if (problem) return { message: problem, sent: false };

  const supabase = await createClient();
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("app_feedback")
    .select("id", { count: "exact", head: true })
    .eq("user_id", profile.id)
    .gte("created_at", dayAgo);
  if ((count ?? 0) >= FEEDBACK_PER_DAY)
    return { message: "That's a lot of ideas for one day. Please send the rest tomorrow.", sent: false };

  const { error } = await supabase.from("app_feedback").insert({ user_id: profile.id, area, body });
  if (error) return { message: "It didn't send. Your suggestion is still here: please try again.", sent: false };
  revalidatePath("/feedback");
  return { message: "Thanks, it's sent. The answer will show below.", sent: true };
}
