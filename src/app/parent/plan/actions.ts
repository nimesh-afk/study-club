"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireRole } from "@/lib/auth";
import { ON_SALE, PRICE_CENTS, givesAccess } from "@/lib/billing/rules";
import { syncSubscription } from "@/lib/billing/service";
import { currentBillingMode, stripe, type StripeSubscription } from "@/lib/billing/stripe";
import { createClient } from "@/lib/supabase/server";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const FAILED = "That didn't work. Nothing has been charged or changed. Please try again.";

// The parent's own child (RLS), their tier and any subscription.
async function loadChild(formData: FormData) {
  const parent = await requireRole(["parent"]);
  const studentId = String(formData.get("student_id") ?? "");
  if (!UUID.test(studentId) || currentBillingMode() === "off") return null;
  const supabase = await createClient();
  const [{ data: child }, { data: subscription }] = await Promise.all([
    supabase.from("profiles").select("id, tier").eq("id", studentId).eq("role", "student").maybeSingle(),
    supabase
      .from("subscriptions")
      .select("parent_id, stripe_customer_id, stripe_subscription_id, status")
      .eq("student_id", studentId)
      .maybeSingle(),
  ]);
  return child ? { parent, child, subscription, supabase } : null;
}

// The ticked subjects that are really on sale.
async function readSubjects(supabase: Awaited<ReturnType<typeof createClient>>, formData: FormData): Promise<string[]> {
  const ticked = new Set(formData.getAll("subject_ids").map(String));
  const { data } = await supabase.from("subjects").select("id").in("code", ON_SALE).order("name");
  return (data ?? []).map((s) => s.id as string).filter((id) => ticked.has(id));
}

async function ownAddress(): Promise<string> {
  const h = await headers();
  return `https://${h.get("x-forwarded-host") ?? h.get("host")}`;
}

// Starts paying: sends the parent to Stripe's own page, where the card details are typed.
export async function startPaying(_previous: string, formData: FormData): Promise<string> {
  const found = await loadChild(formData);
  if (!found) return FAILED;
  const { parent, child, subscription, supabase } = found;
  if (subscription && givesAccess(subscription.status)) return "There's already a subscription for this student.";
  // Someone the club gave Premium to has nothing to pay for.
  if (child.tier !== "free") return "This student's plan already includes everything.";
  const subjects = await readSubjects(supabase, formData);
  if (subjects.length === 0) return "Choose at least one subject.";

  let url: string | null = null;
  try {
    const back = `${await ownAddress()}/parent/plan?student=${child.id}`;
    const { data: login } = await supabase.auth.getUser();
    const metadata = { student_id: child.id as string, parent_id: parent.id, subject_ids: subjects.join(",") };
    const session = await stripe<{ url: string | null }>("POST", "/checkout/sessions", {
      mode: "subscription",
      line_items: [
        {
          quantity: subjects.length,
          price_data: {
            currency: "aud",
            unit_amount: PRICE_CENTS,
            recurring: { interval: "month" },
            product_data: { name: "Study Club Premium, one subject" },
          },
        },
      ],
      // The same parent keeps the same Stripe customer, so their receipts stay together.
      ...(subscription && subscription.parent_id === parent.id
        ? { customer: subscription.stripe_customer_id as string }
        : login.user?.email
          ? { customer_email: login.user.email }
          : {}),
      subscription_data: { metadata },
      success_url: `${back}&paid=1`,
      cancel_url: back,
    });
    url = session.url;
  } catch {
    return FAILED;
  }
  if (!url) return FAILED;
  redirect(url);
}

// Adds or takes away subjects. Stripe works out the difference for the rest of the month.
export async function changeSubjects(_previous: string, formData: FormData): Promise<string> {
  const found = await loadChild(formData);
  if (!found?.subscription || !givesAccess(found.subscription.status)) return FAILED;
  const { child, subscription, supabase } = found;
  if (subscription.parent_id !== found.parent.id) return "Only the parent who pays can change this.";
  const subjects = await readSubjects(supabase, formData);
  if (subjects.length === 0) return "Choose at least one subject, or cancel below.";
  const id = subscription.stripe_subscription_id as string;
  try {
    const now = await stripe<StripeSubscription>("GET", `/subscriptions/${id}`);
    if (now.metadata.student_id !== child.id) return FAILED;
    await stripe("POST", `/subscriptions/${id}`, {
      items: [{ id: now.items.data[0].id, quantity: subjects.length }],
      metadata: { subject_ids: subjects.join(",") },
      proration_behavior: "create_prorations",
    });
    await syncSubscription(id);
  } catch {
    revalidatePath("/parent/plan");
    return "Something went wrong. Please check your subjects below, and try again if they haven't changed.";
  }
  revalidatePath("/parent/plan");
  return "Saved.";
}

// Cancels at the end of the month that's been paid for, or takes that back.
export async function setEnding(_previous: string, formData: FormData): Promise<string> {
  const found = await loadChild(formData);
  if (!found?.subscription || !givesAccess(found.subscription.status)) return FAILED;
  if (found.subscription.parent_id !== found.parent.id) return "Only the parent who pays can change this.";
  const id = found.subscription.stripe_subscription_id as string;
  try {
    await stripe("POST", `/subscriptions/${id}`, { cancel_at_period_end: formData.get("ending") === "yes" });
    await syncSubscription(id);
  } catch {
    revalidatePath("/parent/plan");
    return "Something went wrong. Please check below whether it changed, and try again if it didn't.";
  }
  revalidatePath("/parent/plan");
  return "";
}

// Stripe's own page for changing the card and getting receipts.
export async function openBilling(_previous: string, formData: FormData): Promise<string> {
  const found = await loadChild(formData);
  if (!found?.subscription || found.subscription.parent_id !== found.parent.id) return FAILED;
  let url: string;
  try {
    const session = await stripe<{ url: string }>("POST", "/billing_portal/sessions", {
      customer: found.subscription.stripe_customer_id as string,
      return_url: `${await ownAddress()}/parent/plan?student=${found.child.id}`,
    });
    url = session.url;
  } catch {
    return "That page didn't open. Please try again.";
  }
  redirect(url);
}
