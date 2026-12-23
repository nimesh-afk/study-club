"use server";

// What a payer can do on a plan page: start paying (Stripe Checkout), open Stripe's customer
// portal (card, receipts, cancelling), cancel at the end of the paid month or take that back,
// and choose subjects while on Premium. Card details only ever go to Stripe.
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole, type Profile } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { givesAccess, priceMatches } from "./rules";
import { existingCustomer, loadPlan } from "./plan";
import { syncSubscription } from "./service";
import { currentBillingMode, stripe, type StripePrice } from "./stripe";

const FAILED = "That didn't work. Nothing has been charged or changed. Please try again.";
const ONLY_PAYER = "Only the person who pays can change this.";

function planPath(viewer: Profile, studentId: string): string {
  return viewer.role === "student" ? "/student/plan" : `/parent/plan?student=${studentId}`;
}

async function ownAddress(): Promise<string> {
  const h = await headers();
  return `https://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

async function load(formData: FormData) {
  const viewer = await requireRole(["parent", "student"]);
  if (currentBillingMode() === "off") return null;
  const plan = await loadPlan(viewer, String(formData.get("student_id") ?? ""));
  return plan ? { viewer, plan } : null;
}

// Starts paying: sends the payer to Stripe's own page, where the card details are typed.
export async function startPaying(_previous: string, formData: FormData): Promise<string> {
  const found = await load(formData);
  if (!found?.plan.canPay) return FAILED;
  const { viewer, plan } = found;
  if (plan.live) return "There's already a subscription for this student.";
  // Someone the club gave Premium to has nothing to pay for.
  if (plan.student.tier !== "free") return "This plan already includes everything.";

  let url: string | null = null;
  try {
    const priceId = process.env.STRIPE_PRICE_ID!;
    // The page promises A$20 a month: never send anyone to pay a different price.
    if (!priceMatches(await stripe<StripePrice>("GET", `/prices/${encodeURIComponent(priceId)}`))) {
      console.error("stripe price doesn't match the plan page");
      return FAILED;
    }
    const back = `${await ownAddress()}${planPath(viewer, plan.student.id)}`;
    const customer = await existingCustomer(viewer.id);
    const { data: login } = await (await createClient()).auth.getUser();
    // Code numbers only: never the student's name or email.
    const metadata = { student_id: plan.student.id, payer_id: viewer.id };
    const session = await stripe<{ url: string | null }>("POST", "/checkout/sessions", {
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      // GST is worked out by Stripe from the payer's address, and is inside the A$20.
      automatic_tax: { enabled: true },
      // No buy now, pay later: some payers are 16.
      excluded_payment_method_types: ["klarna", "afterpay_clearpay", "zip"],
      integration_identifier: "hosted_web_0001",
      ...(customer ? { customer, customer_update: { address: "auto" }, billing_address_collection: "required" } : login.user?.email ? { customer_email: login.user.email } : {}),
      client_reference_id: plan.student.id,
      metadata,
      subscription_data: { metadata },
      success_url: `${back}${back.includes("?") ? "&" : "?"}paid=1`,
      cancel_url: back,
    });
    url = session.url;
  } catch {
    return FAILED;
  }
  if (!url) return FAILED;
  redirect(url);
}

// Cancels at the end of the month that's been paid for, or takes that back.
export async function setEnding(_previous: string, formData: FormData): Promise<string> {
  const found = await load(formData);
  if (!found?.plan.live) return FAILED;
  if (!found.plan.isPayer) return ONLY_PAYER;
  const id = found.plan.live.stripe_subscription_id;
  try {
    await stripe("POST", `/subscriptions/${encodeURIComponent(id)}`, { cancel_at_period_end: formData.get("ending") === "yes" });
    await syncSubscription(id);
  } catch {
    revalidatePath("/", "layout");
    return "Something went wrong. Please check below whether it changed, and try again if it didn't.";
  }
  revalidatePath("/", "layout");
  return "";
}

// Stripe's own page for changing the card, getting receipts or cancelling.
export async function openPortal(_previous: string, formData: FormData): Promise<string> {
  const found = await load(formData);
  if (!found?.plan.live) return FAILED;
  if (!found.plan.isPayer) return ONLY_PAYER;
  let url: string;
  try {
    const session = await stripe<{ url: string }>("POST", "/billing_portal/sessions", {
      customer: found.plan.live.stripe_customer_id,
      return_url: `${await ownAddress()}${planPath(found.viewer, found.plan.student.id)}`,
    });
    url = session.url;
  } catch {
    return "That page didn't open. Please try again.";
  }
  redirect(url);
}

// Which subjects the student studies. Premium includes every subject Premium covers at no extra
// cost; taking one away hides it and keeps its progress.
export async function chooseSubjects(_previous: string, formData: FormData): Promise<string> {
  const found = await load(formData);
  if (!found?.plan.live) return FAILED;
  const { plan } = found;
  if (!plan.isPayer) return ONLY_PAYER;
  if (plan.student.tier !== "premium" || !givesAccess(plan.live!.status, plan.live!.payment_failed_at)) return FAILED;
  const allowed = new Set(plan.covered.map((s) => s.id));
  const wanted = [...new Set(formData.getAll("subject_ids").map(String))].filter((id) => allowed.has(id));
  if (wanted.length === 0) return "Choose at least one subject.";

  const admin = createAdminClient();
  const { error: addError } = await admin
    .from("student_subjects")
    .upsert(wanted.map((id) => ({ student_id: plan.student.id, subject_id: id })), { onConflict: "student_id,subject_id", ignoreDuplicates: true });
  const { error: removeError } = addError
    ? { error: addError }
    : await admin
        .from("student_subjects")
        .delete()
        .eq("student_id", plan.student.id)
        .in("subject_id", [...allowed].filter((id) => !wanted.includes(id)));
  revalidatePath("/", "layout");
  return removeError ? "Something went wrong. Please check the subjects below and try again." : "Saved.";
}
