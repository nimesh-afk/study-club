// Server-only: saves which subjects a student studies, out of the ones they may choose from
// (`choices`). The caller has checked who is asking and what their plan includes.
import type { createAdminClient } from "@/lib/supabase/admin";

export async function saveSubjects(
  admin: ReturnType<typeof createAdminClient>,
  studentId: string,
  wanted: string[],
  choices: string[],
): Promise<boolean> {
  const { error } = await admin
    .from("student_subjects")
    .upsert(wanted.map((id) => ({ student_id: studentId, subject_id: id })), { onConflict: "student_id,subject_id", ignoreDuplicates: true });
  if (error) return false;
  const { error: removeError } = await admin
    .from("student_subjects")
    .delete()
    .eq("student_id", studentId)
    .in("subject_id", choices.filter((id) => !wanted.includes(id)));
  return !removeError;
}
