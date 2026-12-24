// Server-only: turns what Stripe says into what a student's account includes.
// Uses the admin client because nobody may write a subscription or a tier themselves.
// Never log what Stripe sends: it can hold a parent's details.
import { createAdminClient } from "@/lib/supabase/admin";
import { rewardDaysEnd } from "@/lib/invites/rewards-service";
import { chargeIdOf, customerIdOf, givesAccess, stillBilling, subjectOnFree, subscriptionIdOf } from "./rules";
import { stripe, type StripeInvoicePayments, type StripeInvoices, type StripeSubscription } from "./stripe";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
type Admin = ReturnType<typeof createAdminClient>;

export type StripeEvent = { id: string; type: string; created: number; livemode: boolean; data: { object: Record<string, unknown> } };

// Handles one message from Stripe, once. Throws if anything doesn't save, so Stripe sends it again.
export async function handleEvent(event: StripeEvent): Promise<void> {
  const admin = createAdminClient();
  const { data: seen, error: seenError } = await admin.from("stripe_events").select("id").eq("id", event.id).maybeSingle();
  if (seenError) throw new Error("Could not read the events.");
  if (seen) return;

  const object = event.data.object as Parameters<typeof subscriptionIdOf>[1];
  const at = new Date(event.created * 1000).toISOString();
  const subscriptionId = subscriptionIdOf(event.type, object);

  if (event.type === "invoice.payment_failed" && subscriptionId) {
    // Only the first failure starts the grace.
    const { error } = await admin
      .from("subscriptions")
      .update({ payment_failed_at: at })
      .eq("stripe_subscription_id", subscriptionId)
      .is("payment_failed_at", null);
    if (error) throw new Error("Could not save the failed payment.");
  }
  if (event.type === "invoice.paid" && subscriptionId) {
    const { error } = await admin.from("subscriptions").update({ payment_failed_at: null }).eq("stripe_subscription_id", subscriptionId);
    if (error) throw new Error("Could not save the payment.");
  }
  if (event.type === "charge.refunded") {
    // Refunds are given by hand in Stripe (the rule is on /refunds), and one changes no tier: it's
    // recorded for the admin. A charge names its customer; a parent paying for two children has one customer.
    const customer = customerIdOf(object);
    if (customer) {
      const { error } = await admin.from("subscriptions").update({ last_refund_at: at }).eq("stripe_customer_id", customer);
      if (error) throw new Error("Could not save the refund.");
    }
  } else if (event.type === "charge.dispute.created" || event.type === "radar.early_fraud_warning.created") {
    // Recorded for the admin, who answers it in Stripe. It changes no tier: a child shouldn't lose
    // Premium over a question between a payer and their bank.
    const chargeId = chargeIdOf(object);
    const customer = chargeId
      ? customerIdOf(await stripe<{ customer: string | null }>("GET", `/charges/${encodeURIComponent(chargeId)}`))
      : null;
    if (customer) {
      const { error } = await admin.from("subscriptions").update({ last_dispute_at: at }).eq("stripe_customer_id", customer);
      if (error) throw new Error("Could not save the dispute.");
    }
  } else if (subscriptionId) {
    await syncSubscription(subscriptionId, admin);
  }

  const { error } = await admin.from("stripe_events").upsert({ id: event.id, type: event.type }, { onConflict: "id", ignoreDuplicates: true });
  if (error) throw new Error("Could not record the event.");
}

// Copies one subscription from Stripe and sets the student's tier to match. Always asks Stripe
// for the latest, so messages that arrive late, twice or out of order do no harm.
export async function syncSubscription(subscriptionId: string, admin: Admin = createAdminClient()): Promise<void> {
  const sub = await stripe<StripeSubscription>("GET", `/subscriptions/${encodeURIComponent(subscriptionId)}`);
  const { student_id: studentId, payer_id: payerId } = sub.metadata;
  // Not one of ours (another product on the same Stripe account).
  if (!UUID.test(studentId ?? "") || !UUID.test(payerId ?? "")) return;
  // Before the checks below, so it also happens for an old plan or a deleted account.
  if (sub.status === "canceled") await voidUnpaidInvoices(sub.id);

  const { data: people, error: peopleError } = await admin.from("profiles").select("id, role, tier").in("id", [studentId, payerId]);
  if (peopleError) throw new Error("Could not read the accounts.");
  const student = people.find((p) => p.id === studentId && p.role === "student");
  if (!student) {
    // The account has been deleted: don't keep charging for it.
    if (stillBilling(sub.status)) await stripe("DELETE", `/subscriptions/${sub.id}`);
    return;
  }

  const { data: saved, error: savedError } = await admin
    .from("subscriptions")
    .select("stripe_subscription_id, status, payment_failed_at, free_subject_id")
    .eq("student_id", studentId)
    .maybeSingle();
  if (savedError) throw new Error("Could not read the subscription.");
  const other = saved && saved.stripe_subscription_id !== sub.id;
  // An old, finished subscription must not undo the one that replaced it.
  if (other && !stillBilling(sub.status)) return;
  // Two people paid at the same moment: keep the first, give the second its money back and stop it.
  // Refund first: if that fails, Stripe sends the message again and both steps are retried.
  if (other && stillBilling(saved.status)) {
    await refundLatestPayment(sub);
    await stripe("DELETE", `/subscriptions/${sub.id}`);
    return;
  }

  // The subject they had on Free, remembered when they start paying, so it's the one they keep.
  let freeSubjectId = other ? null : (saved?.free_subject_id ?? null);
  if (!saved || other) {
    const { data: enrolled } = await admin.from("student_subjects").select("subject_id").eq("student_id", studentId);
    freeSubjectId = enrolled?.length === 1 ? enrolled[0].subject_id : null;
  }

  const paidUntil = sub.items.data[0]?.current_period_end;
  const paymentFailedAt = other ? null : (saved?.payment_failed_at ?? null);
  const { error: saveError } = await admin.from("subscriptions").upsert({
    student_id: studentId,
    payer_id: people.some((p) => p.id === payerId) ? payerId : null,
    stripe_customer_id: sub.customer,
    stripe_subscription_id: sub.id,
    status: sub.status,
    paid_until: paidUntil ? new Date(paidUntil * 1000).toISOString() : null,
    ending: sub.cancel_at_period_end || sub.cancel_at !== null,
    payment_failed_at: sub.status === "active" || sub.status === "trialing" ? null : paymentFailedAt,
    free_subject_id: freeSubjectId,
    updated_at: new Date().toISOString(),
  });
  if (saveError) throw new Error("Could not save the subscription.");

  // Not paid for yet (the first payment is still going through): nothing changes.
  if (sub.status === "incomplete" || sub.status === "incomplete_expired") return;
  await setTier(admin, studentId, student.tier, givesAccess(sub.status, paymentFailedAt), freeSubjectId);
}

// A plan that ended because a card kept failing leaves its last bill open, and the payer could still
// pay it on Stripe's page and get nothing for it. So the bill is cancelled. Safe to run twice: a
// cancelled bill is no longer open. If one is paid at that moment, Stripe refuses and tries us again.
async function voidUnpaidInvoices(subscriptionId: string): Promise<void> {
  const open = await stripe<StripeInvoices>("GET", `/invoices?subscription=${encodeURIComponent(subscriptionId)}&status=open&limit=100`);
  for (const invoice of open.data) await stripe("POST", `/invoices/${encodeURIComponent(invoice.id)}/void`);
}

// Gives back what a duplicate subscription was charged. Safe to run twice: the key stops a second refund.
async function refundLatestPayment(sub: StripeSubscription): Promise<void> {
  if (!sub.latest_invoice) return;
  const paid = await stripe<StripeInvoicePayments>("GET", `/invoice_payments?invoice=${encodeURIComponent(sub.latest_invoice)}&status=paid`);
  for (const { payment } of paid.data) {
    if (!payment.payment_intent) continue;
    const refund = { payment_intent: payment.payment_intent, reason: "duplicate" };
    await stripe("POST", "/refunds", refund, `duplicate-${payment.payment_intent}`);
  }
}

// Premium while paid; Free after. Free has one subject, so the others are put away: their
// progress stays and comes back with Premium. Nothing is ever deleted.
async function setTier(admin: Admin, studentId: string, current: string, paid: boolean, freeSubjectId: string | null) {
  // Only between Free and Premium: a Mentor tier the admin chose stays as it is.
  if (paid ? current !== "free" : current !== "premium") return;
  // Days earned by inviting a friend carry on after a paid plan stops.
  const earned = paid ? null : await rewardDaysEnd(admin, studentId);
  if (earned && new Date(earned) > new Date()) return;
  const tier = paid ? "premium" : "free";
  if (!paid) {
    const { data: enrolled, error } = await admin.from("student_subjects").select("subject_id, subjects (name)").eq("student_id", studentId);
    if (error) throw new Error("Could not read the subjects.");
    const keep = subjectOnFree(
      enrolled.map((e) => ({ id: e.subject_id, name: (e.subjects as unknown as { name: string } | null)?.name ?? "" })),
      freeSubjectId,
    );
    if (keep) {
      const { error: removeError } = await admin.from("student_subjects").delete().eq("student_id", studentId).neq("subject_id", keep);
      if (removeError) throw new Error("Could not save the subjects.");
    }
  } else {
    // Paying accounts see only Study Club's own questions (src/lib/question-rights.ts), so an
    // unfinished quiz drawn under the old rule is put away; the next draw follows the new one.
    const { error: quizError } = await admin.from("checkpoint_attempts").delete().eq("student_id", studentId).eq("status", "open");
    if (quizError) throw new Error("Could not put away the open quiz.");
  }
  const { error: tierError } = await admin.from("profiles").update({ tier }).eq("id", studentId);
  if (tierError) throw new Error("Could not save the tier.");
}

// Stops every subscription that would keep charging for this account (as the student, or as
// the payer). Used before an account is deleted. Throws if any can't be stopped.
export async function cancelSubscriptionsFor(admin: Admin, personId: string): Promise<void> {
  const { data, error } = await admin
    .from("subscriptions")
    .select("stripe_subscription_id, status")
    .or(`student_id.eq.${personId},payer_id.eq.${personId}`);
  if (error) throw new Error("Could not read the subscriptions.");
  for (const s of data.filter((s) => stillBilling(s.status))) await stripe("DELETE", `/subscriptions/${s.stripe_subscription_id}`);
}
