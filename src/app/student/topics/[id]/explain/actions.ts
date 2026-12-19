"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { AI_PAUSED_MESSAGE } from "@/lib/ai/budget";
import { checkExplanation } from "@/lib/explain/service";
import { TIER_RULES } from "@/lib/tiers";
import { explanationProblem } from "@/lib/explain/rules";
import { reached, type Stage } from "@/lib/progress/stages";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Checks the student's explanation, then shows the result. Returns a message
// only if something went wrong (the student's text stays in the box).
export async function submitExplanation(_previous: string, formData: FormData): Promise<string> {
  const profile = await requireRole(["student"]);
  if (!TIER_RULES[profile.tier].teach) return "This isn't part of your plan.";
  const topicId = String(formData.get("objective_id") ?? "");
  const text = String(formData.get("explanation") ?? "").trim();
  if (!UUID.test(topicId)) return "Topic not found.";
  const problem = explanationProblem(text);
  if (problem) return problem;

  // Student session (RLS): approved topics of their own subjects, own progress.
  const supabase = await createClient();
  const [{ data: topic }, { data: progress }] = await Promise.all([
    supabase.from("objectives").select("id, title, statement, key_points").eq("id", topicId).eq("status", "approved").maybeSingle(),
    supabase.from("topic_progress").select("stage").eq("student_id", profile.id).eq("objective_id", topicId).maybeSingle(),
  ]);
  if (!topic) return "Topic not found.";
  if (!reached((progress?.stage ?? "locked") as Stage, "secure"))
    return "This topic needs to be Secure first. Catch up on its daily review, then come back.";

  const result = await checkExplanation({
    admin: createAdminClient(),
    studentId: profile.id,
    topic: { id: topic.id, title: topic.title ?? topic.statement, keyPoints: (topic.key_points as string[] | null) ?? [] },
    text,
  });
  if (!result.ok)
    return result.paused ? AI_PAUSED_MESSAGE : "The check didn't work this time. Your explanation is still here: please send it again.";

  revalidatePath(`/student/topics/${topicId}`);
  revalidatePath("/student");
  redirect(`/student/topics/${topicId}/explain?try=${result.id}${result.concern ? "&care=1" : ""}`);
}
