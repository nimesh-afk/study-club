// Can this student take this topic's checkpoint? Used by the checkpoint page
// and the "start checkpoint" action so both apply the same rule.
// Uses the student's own session (RLS: approved topics, own progress).

import { createClient } from "@/lib/supabase/server";
import { canStartTopic, canTakeCheckpoint, type Stage } from "@/lib/progress/stages";

export type CheckpointAccess = { stage: Stage; allowed: boolean };

// null if the topic doesn't exist or isn't approved.
export async function checkpointAccess(
  studentId: string,
  topicId: string,
): Promise<CheckpointAccess | null> {
  const supabase = await createClient();
  const { data: topic } = await supabase
    .from("objectives")
    .select("id, subject_id, locked, sort_order")
    .eq("id", topicId)
    .eq("status", "approved")
    .maybeSingle();
  if (!topic) return null;

  const [{ data: subjectTopics }, { data: progress }] = await Promise.all([
    supabase.from("objectives").select("id, sort_order").eq("subject_id", topic.subject_id).eq("status", "approved"),
    supabase.from("topic_progress").select("objective_id, stage").eq("student_id", studentId),
  ]);
  const stageOf = (id: string) =>
    ((progress ?? []).find((p) => p.objective_id === id)?.stage ?? "locked") as Stage;
  const stage = stageOf(topic.id);
  const open = canStartTopic(topic, subjectTopics ?? [], stageOf);
  return { stage, allowed: canTakeCheckpoint(stage, open) };
}
