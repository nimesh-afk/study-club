// Which questions a student may be shown (roadmap jobs 13, 14 and A). Three levels:
//   * "all": every approved question, VCAA's past exam questions included. Only for students an
//     admin has allowed (profiles.exam_questions), and never for a paying account, because VCAA's
//     permission is needed for paid use.
//   * "original": questions we wrote, whose source_ref starts "Original ". The default.
//   * "own": a paying account (job A, Nimesh 23 December 2026), or a tutor's student unless the
//     admin has switched their setting on (job B). Questions we wrote, leaving out the
//     ones modelled on the Edrolo book (refs like "Original T05, modelled on Edrolo 3F Q10"),
//     whose sale isn't settled (job 14).
// Anything unlabelled counts as NOT ours.
import type { createAdminClient } from "@/lib/supabase/admin";
import { stillBilling } from "./billing/rules.ts";
import { TUTORS_OPEN } from "./tutors/rules.ts";

type Admin = ReturnType<typeof createAdminClient>;
export type QuestionRights = "all" | "original" | "own";

// For database queries.
export const ORIGINAL_REF = "Original %";
export const BOOK_MODELLED_REF = "%edrolo%"; // with ilike: any case

export function mayShow(sourceRef: string | null, rights: QuestionRights): boolean {
  if (rights === "all") return true;
  if (!sourceRef?.startsWith("Original ")) return false;
  return rights === "original" || !/edrolo/i.test(sourceRef);
}

// How to narrow a questions query to what these rights allow:
//   if (f.like) query = query.like("source_ref", f.like);
//   if (f.notIlike) query = query.not("source_ref", "ilike", f.notIlike);
export function questionFilters(rights: QuestionRights): { like: string | null; notIlike: string | null } {
  if (rights === "all") return { like: null, notIlike: null };
  return { like: ORIGINAL_REF, notIlike: rights === "own" ? BOOK_MODELLED_REF : null };
}

export function rightsFor(examQuestions: boolean, paying: boolean, tutored = false): QuestionRights {
  if (paying) return "own";
  if (examQuestions) return "all";
  return tutored ? "own" : "original";
}

// The student's rights. If anything can't be read, the strictest answer.
export async function questionRights(admin: Admin, studentId: string): Promise<QuestionRights> {
  const [{ data: profile, error: profileError }, { data: subscription, error: subscriptionError }, { count: tutors, error: tutorError }] =
    await Promise.all([
      admin.from("profiles").select("exam_questions").eq("id", studentId).maybeSingle(),
      admin.from("subscriptions").select("status").eq("student_id", studentId).maybeSingle(),
      // No tutor can be linked while tutors are switched off (and the 'tutor' link may not exist yet).
      TUTORS_OPEN
        ? admin.from("student_links").select("linked_user_id", { count: "exact", head: true }).eq("student_id", studentId).eq("relationship", "tutor")
        : { count: 0, error: null },
    ]);
  if (profileError || subscriptionError || tutorError) return "own";
  return rightsFor(profile?.exam_questions === true, subscription ? stillBilling(subscription.status) : false, (tutors ?? 0) > 0);
}
