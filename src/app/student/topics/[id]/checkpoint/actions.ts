"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { AI_PAUSED_MESSAGE } from "@/lib/ai/budget";
import { markAttempt, openOrStartAttempt } from "@/lib/checkpoint/service";
import { checkpointAccess } from "@/lib/progress/access";
import { cleanMs } from "@/lib/ratings/times";
import { ensureDeck } from "@/lib/srs/service";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type CheckpointState = { message: string; isError: boolean };

// Starts a checkpoint (or reopens the unfinished one) and shows it.
export async function startCheckpoint(formData: FormData): Promise<void> {
  const profile = await requireRole(["student"]);
  const topicId = String(formData.get("objective_id") ?? "");
  if (!UUID.test(topicId)) return;
  const access = await checkpointAccess(profile.id, topicId);
  if (!access?.allowed) redirect(`/student/topics/${topicId}`);
  const attemptId = await openOrStartAttempt(createAdminClient(), profile.id, topicId);
  redirect(`/student/topics/${topicId}/checkpoint${attemptId ? "" : "?notready=1"}`);
}

// Marks the student's answers and shows the results.
export async function submitCheckpoint(
  _previous: CheckpointState,
  formData: FormData,
): Promise<CheckpointState> {
  const profile = await requireRole(["student"]);
  const attemptId = String(formData.get("attempt_id") ?? "");
  const topicId = String(formData.get("objective_id") ?? "");
  if (!UUID.test(attemptId) || !UUID.test(topicId)) return { message: "Quiz not found.", isError: true };

  const responses = new Map<string, string>();
  const times = new Map<string, number>();
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("q_") && typeof value === "string") responses.set(key.slice(2), value);
    const ms = key.startsWith("t_") ? cleanMs(value) : null;
    if (ms !== null) times.set(key.slice(2), ms);
  }

  const admin = createAdminClient();
  const result = await markAttempt({ admin, attemptId, studentId: profile.id, responses, times });
  if (!result.ok)
    return {
      message: result.paused ? AI_PAUSED_MESSAGE : "Marking didn't work this time. Your answers are still here: please submit again.",
      isError: true,
    };

  // Wrong answers (and, on a pass, the whole topic) go into the daily review.
  await ensureDeck(admin, profile.id);

  revalidatePath(`/student/topics/${topicId}`);
  revalidatePath("/student");
  redirect(`/student/topics/${topicId}/checkpoint?attempt=${attemptId}${result.concern ? "&care=1" : ""}`);
}
