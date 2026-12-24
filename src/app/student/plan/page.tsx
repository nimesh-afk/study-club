import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { PlanView } from "@/components/plan-view";
import { loadPlan } from "@/lib/billing/plan";
import { currentBillingMode } from "@/lib/billing/stripe";
import { BackLink } from "@/components/back-link";

// A student's own plan page: any student can pay for themself (Nimesh, 24 December 2026).
// Nothing links here except the plain "Your plan" link in the footer.
export default async function StudentPlanPage({ searchParams }: PageProps<"/student/plan">) {
  const profile = await requireRole(["student"]);
  const mode = currentBillingMode();
  if (mode === "off") notFound();
  const plan = await loadPlan(profile, profile.id);
  if (!plan) notFound();
  const { paid } = await searchParams;
  return (
    <SignedInShell profile={profile}>
      <BackLink href="/student">Home</BackLink>
      <div className="">
        <PlanView plan={plan} mode={mode} paid={paid === "1"} self />
      </div>
    </SignedInShell>
  );
}
