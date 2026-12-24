// Server-only: who may see and pay for one student's plan, and what it is now.
// Reads with the admin client, but only after checking that the person asking is a parent
// linked to the student, or the student themself (16 or over, agreed for themself).
import type { Profile } from "@/lib/auth";
import { rewardDaysEnd } from "@/lib/invites/rewards-service";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Tier } from "@/lib/tiers";
import { COVERED, mayPay, paysForSelf, stillBilling } from "./rules";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export type PlanSubscription = {
  payer_id: string | null;
  stripe_customer_id: string;
  stripe_subscription_id: string;
  status: string;
  paid_until: string | null;
  ending: boolean;
  payment_failed_at: string | null;
};

export type Plan = {
  student: { id: string; name: string; tier: Tier };
  // Can this person start paying (a linked parent, or the student at 16+)?
  canPay: boolean;
  // The subscription, if one is still billing.
  live: PlanSubscription | null;
  // Is the person asking the one who pays?
  isPayer: boolean;
  covered: { id: string; name: string }[];
  enrolled: string[];
  // Premium from inviting a friend or being invited, until this moment.
  rewardUntil: string | null;
};

// Null if this person may not see this student's plan.
export async function loadPlan(viewer: Profile, studentId: string): Promise<Plan | null> {
  if (!UUID.test(studentId)) return null;
  if (viewer.role === "student" && viewer.id !== studentId) return null;
  const admin = createAdminClient();
  const [{ data: student }, { data: links }, { data: sub }, { data: subjects }, { data: enrolled }, rewardUntil] = await Promise.all([
    admin.from("profiles").select("id, role, display_name, tier, year_level, agrees_for_self, self_agreed_at").eq("id", studentId).maybeSingle(),
    admin.from("student_links").select("linked_user_id").eq("student_id", studentId).eq("relationship", "parent"),
    admin
      .from("subscriptions")
      .select("payer_id, stripe_customer_id, stripe_subscription_id, status, paid_until, ending, payment_failed_at")
      .eq("student_id", studentId)
      .maybeSingle(),
    admin.from("subjects").select("id, name").in("code", COVERED).order("name"),
    admin.from("student_subjects").select("subject_id").eq("student_id", studentId),
    rewardDaysEnd(admin, studentId),
  ]);
  if (!student || student.role !== "student") return null;
  const parents = (links ?? []).map((l) => l.linked_user_id as string);
  // Parents linked to the student see it; the student only if they could pay for themself.
  if (viewer.role === "parent" && !parents.includes(viewer.id)) return null;
  if (viewer.role === "student" && !paysForSelf(student)) return null;
  if (viewer.role !== "parent" && viewer.role !== "student") return null;

  const live = sub && stillBilling(sub.status) ? (sub as PlanSubscription) : null;
  return {
    student: { id: student.id, name: student.display_name, tier: student.tier as Tier },
    canPay: mayPay(viewer, student, parents),
    live,
    isPayer: live?.payer_id === viewer.id,
    covered: subjects ?? [],
    enrolled: (enrolled ?? []).map((e) => e.subject_id as string),
    rewardUntil,
  };
}

// The Stripe customer this payer already has, so their receipts stay together.
export async function existingCustomer(payerId: string): Promise<string | null> {
  const { data } = await createAdminClient().from("subscriptions").select("stripe_customer_id").eq("payer_id", payerId).limit(1);
  return data?.[0]?.stripe_customer_id ?? null;
}
