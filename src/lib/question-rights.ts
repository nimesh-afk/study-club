// Which questions a student may be shown (roadmap job 13). VCAA's past exam questions need
// VCAA's permission for paid use, so they're only for students an admin has allowed
// (profiles.exam_questions). Everyone else gets questions we wrote ourselves: the ones
// whose source_ref starts "Original". Anything unlabelled counts as NOT ours.
import type { createAdminClient } from "@/lib/supabase/admin";

type Admin = ReturnType<typeof createAdminClient>;

// For a database query: .like("source_ref", ORIGINAL_REF)
export const ORIGINAL_REF = "Original %";

export function mayShow(sourceRef: string | null, examQuestions: boolean): boolean {
  return examQuestions || (sourceRef?.startsWith("Original ") ?? false);
}

// The student's setting. If it can't be read, the answer is no.
export async function seesExamQuestions(admin: Admin, studentId: string): Promise<boolean> {
  const { data } = await admin.from("profiles").select("exam_questions").eq("id", studentId).maybeSingle();
  return data?.exam_questions === true;
}
