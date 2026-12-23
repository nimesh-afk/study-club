import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { PlanView } from "@/components/plan-view";
import { loadPlan } from "@/lib/billing/plan";
import { currentBillingMode } from "@/lib/billing/stripe";

// A student's own plan page: only for students of 16 or over who agreed for themselves
// (loadPlan checks). Younger students get "not found", so they never reach a checkout.
// Nothing links here except the plain "Your plan" link in the footer, shown only to them.
export default async function StudentPlanPage({ searchParams }: PageProps<"/student/plan">) {
  const profile = await requireRole(["student"]);
  const mode = currentBillingMode();
  if (mode === "off") notFound();
  const plan = await loadPlan(profile, profile.id);
  if (!plan) notFound();
  const { paid } = await searchParams;
  return (
    <SignedInShell profile={profile}>
      <Link href="/student" className="text-sm text-zinc-600">
        ← Home
      </Link>
      <div className="mt-2">
        <PlanView plan={plan} mode={mode} paid={paid === "1"} self />
      </div>
    </SignedInShell>
  );
}
