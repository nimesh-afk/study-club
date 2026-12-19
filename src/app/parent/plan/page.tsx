import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { ON_SALE, SELLER, givesAccess } from "@/lib/billing/rules";
import { currentBillingMode } from "@/lib/billing/stripe";
import { showDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { TIER_RULES, type Tier } from "@/lib/tiers";
import { BillingButton, CancelForm, SubjectsForm } from "./plan-forms";

// A parent's page for one child's plan: choose subjects, pay, change or cancel.
export default async function PlanPage({ searchParams }: PageProps<"/parent/plan">) {
  const profile = await requireRole(["parent"]);
  const mode = currentBillingMode();
  if (mode === "off") notFound();
  const { student: id, paid } = await searchParams;
  if (typeof id !== "string") notFound();
  const supabase = await createClient();
  // RLS: this parent's own child only.
  const [{ data: child }, { data: sub }, { data: subjects }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, tier").eq("id", id).eq("role", "student").maybeSingle(),
    supabase.from("subscriptions").select("parent_id, status, subject_ids, paid_until, ending").eq("student_id", id).maybeSingle(),
    supabase.from("subjects").select("id, name").in("code", ON_SALE).order("name"),
  ]);
  if (!child) notFound();
  const live = sub && givesAccess(sub.status) ? sub : null;
  const mine = live?.parent_id === profile.id;
  const until = live?.paid_until ? showDate(live.paid_until) : null;

  return (
    <SignedInShell profile={profile}>
      <Link href={`/parent?student=${child.id}`} className="text-sm text-zinc-600">
        ← {child.display_name}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{child.display_name}&apos;s plan</h1>
      <p className="mt-1 text-zinc-600">
        Now on <strong>{TIER_RULES[child.tier as Tier].label}</strong>
        {live && until ? (live.ending ? `, ending ${until}` : `, renews ${until}`) : ""}
      </p>
      {mode === "test" && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <strong>Test mode.</strong> Nothing is really charged, and real cards don&apos;t work.
        </p>
      )}
      {paid && !live && (
        <p role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
          Thank you. Your payment is going through, which can take a minute. Refresh this page to see the plan.
        </p>
      )}
      {live?.status === "past_due" && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          Your last payment didn&apos;t go through. Please check your card below: we&apos;ll try it again.
        </p>
      )}

      {live && !mine ? (
        <p className="mt-6">Another parent pays for this plan, so only they can change it.</p>
      ) : live ? (
        <div className="mt-6 flex flex-col gap-8">
          {!live.ending && <SubjectsForm key={live.subject_ids.join()} studentId={child.id} subjects={subjects ?? []} current={live.subject_ids} />}
          <BillingButton studentId={child.id} />
          <CancelForm studentId={child.id} ending={live.ending} until={until} />
        </div>
      ) : child.tier !== "free" ? (
        <p className="mt-6">This plan already includes everything, so there&apos;s nothing to pay.</p>
      ) : paid ? null : (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">Premium</h2>
          <ul className="mt-2 mb-6 list-disc space-y-1 pl-5">
            <li>An AI checks written answers in the daily review and explains what was missed.</li>
            <li>&quot;Teach this topic&quot;: your child explains a topic and the AI checks it against the course.</li>
            <li>As many of the subjects below as you choose.</li>
          </ul>
          <SubjectsForm studentId={child.id} subjects={subjects ?? []} current={[]} />
        </div>
      )}
      <p className="mt-8 text-sm text-zinc-600">
        Sold by {SELLER}. Payments are handled by Stripe, and we never see or keep your card number.
      </p>
    </SignedInShell>
  );
}
