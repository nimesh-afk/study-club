// Server-only: turns what Stripe says into what a student's account includes.
// Uses the admin client because nobody may write a subscription or a tier themselves.
import { createAdminClient } from "@/lib/supabase/admin";
import { givesAccess } from "./rules";
import { stripe, type StripeSubscription } from "./stripe";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Copies one subscription from Stripe and updates the student's tier and subjects to match.
// Always asks Stripe for the latest, so messages that arrive late or twice do no harm.
// Throws if anything doesn't save, so Stripe sends the message again.
export async function syncSubscription(subscriptionId: string): Promise<void> {
  const sub = await stripe<StripeSubscription>("GET", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  const { student_id: studentId, parent_id: parentId } = sub.metadata;
  const subjectIds = (sub.metadata.subject_ids ?? "").split(",").filter((id) => UUID.test(id));
  // Not one of ours (another product on the same Stripe account).
  if (!UUID.test(studentId ?? "") || !UUID.test(parentId ?? "") || subjectIds.length === 0) return;

  const admin = createAdminClient();
  const { data: people, error: peopleError } = await admin.from("profiles").select("id, role").in("id", [studentId, parentId]);
  if (peopleError) throw new Error("Could not read the accounts.");
  if (!people.some((p) => p.id === studentId && p.role === "student")) {
    // The account has been deleted: don't keep charging for it.
    if (givesAccess(sub.status)) await stripe("DELETE", `/subscriptions/${sub.id}`);
    return;
  }

  const { data: saved, error: savedError } = await admin
    .from("subscriptions")
    .select("stripe_subscription_id, status")
    .eq("student_id", studentId)
    .maybeSingle();
  if (savedError) throw new Error("Could not read the subscription.");
  const other = saved && saved.stripe_subscription_id !== sub.id;
  // An old, finished subscription must not undo the one that replaced it.
  if (other && !givesAccess(sub.status)) return;
  // Two parents paid at the same moment: keep the first, stop the second.
  if (other && givesAccess(saved.status)) {
    console.error("second subscription for one student: stopped, needs a refund in Stripe");
    await stripe("DELETE", `/subscriptions/${sub.id}`);
    return;
  }

  const paidUntil = sub.items.data[0]?.current_period_end;
  const { error: saveError } = await admin.from("subscriptions").upsert({
    student_id: studentId,
    parent_id: people.some((p) => p.id === parentId) ? parentId : null,
    stripe_customer_id: sub.customer,
    stripe_subscription_id: sub.id,
    status: sub.status,
    subject_ids: subjectIds,
    paid_until: paidUntil ? new Date(paidUntil * 1000).toISOString() : null,
    ending: sub.cancel_at_period_end || sub.cancel_at !== null,
    updated_at: new Date().toISOString(),
  });
  if (saveError) throw new Error("Could not save the subscription.");

  // Not paid for yet (the first payment is still going through): nothing changes.
  if (sub.status === "incomplete" || sub.status === "incomplete_expired") return;

  // Paid: Premium with those subjects. Ended: Free, which keeps the first one. Progress in the
  // others stays and comes back with them.
  const paid = givesAccess(sub.status);
  const enrolled = paid ? subjectIds : subjectIds.slice(0, 1);
  const { error: addError } = await admin
    .from("student_subjects")
    .upsert(enrolled.map((id) => ({ student_id: studentId, subject_id: id })), {
      onConflict: "student_id,subject_id",
      ignoreDuplicates: true,
    });
  if (addError) throw new Error("Could not save the subjects.");
  const { error: removeError } = await admin
    .from("student_subjects")
    .delete()
    .eq("student_id", studentId)
    .not("subject_id", "in", `(${enrolled.join(",")})`);
  if (removeError) throw new Error("Could not save the subjects.");
  const { error: tierError } = await admin.from("profiles").update({ tier: paid ? "premium" : "free" }).eq("id", studentId);
  if (tierError) throw new Error("Could not save the tier.");
}
