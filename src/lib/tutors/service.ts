// Server-only: what a tutor may see beyond the shared dashboard. Only call it for a student the
// tutor's own session could read (loadDashboards, RLS). Status and result only, never answers.
import { createAdminClient } from "@/lib/supabase/admin";
import { quizCounts } from "./rules";

export async function recentQuizCounts(studentId: string, now = new Date()) {
  const { data } = await createAdminClient()
    .from("checkpoint_attempts")
    .select("status, passed, created_at")
    .eq("student_id", studentId)
    .gte("created_at", new Date(now.getTime() - 7 * 86_400_000).toISOString());
  return quizCounts(data ?? [], now);
}
