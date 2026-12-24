// Which questions a student may be shown (roadmap jobs 13, 14, 23 and A). Two levels:
//   * "all": every approved question, VCAA's past exam questions included. Only for students an
//     admin has allowed (profiles.exam_questions), and never for a paying account, because VCAA's
//     permission is needed for paid use.
//   * "own": everyone else, so everyone who joins by themselves, every paying account and every
//     tutor's student. Questions we wrote (source_ref starts "Original "), leaving out the
//     ones modelled on the Edrolo book (refs like "Original T05, modelled on Edrolo 3F Q10"),
//     because the permission we have is for the club (job 14).
// Anything unlabelled counts as NOT ours.
import type { createAdminClient } from "@/lib/supabase/admin";
import { stillBilling } from "./billing/rules.ts";

type Admin = ReturnType<typeof createAdminClient>;
export type QuestionRights = "all" | "own";

// For database queries.
export const ORIGINAL_REF = "Original %";
export const BOOK_MODELLED_REF = "%edrolo%"; // with ilike: any case

export function mayShow(sourceRef: string | null, rights: QuestionRights): boolean {
  if (rights === "all") return true;
  return sourceRef !== null && sourceRef.startsWith("Original ") && !/edrolo/i.test(sourceRef);
}

// How to narrow a questions query to what these rights allow:
//   if (f.like) query = query.like("source_ref", f.like);
//   if (f.notIlike) query = query.not("source_ref", "ilike", f.notIlike);
export function questionFilters(rights: QuestionRights): { like: string | null; notIlike: string | null } {
  if (rights === "all") return { like: null, notIlike: null };
  return { like: ORIGINAL_REF, notIlike: BOOK_MODELLED_REF };
}

export function rightsFor(examQuestions: boolean, paying: boolean): QuestionRights {
  return examQuestions && !paying ? "all" : "own";
}

// The student's rights. If anything can't be read, the strictest answer.
export async function questionRights(admin: Admin, studentId: string): Promise<QuestionRights> {
  const [{ data: profile, error: profileError }, { data: subscription, error: subscriptionError }] = await Promise.all([
    admin.from("profiles").select("exam_questions").eq("id", studentId).maybeSingle(),
    admin.from("subscriptions").select("status").eq("student_id", studentId).maybeSingle(),
  ]);
  if (profileError || subscriptionError) return "own";
  return rightsFor(profile?.exam_questions === true, subscription ? stillBilling(subscription.status) : false);
}
