import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { PlanView } from "@/components/plan-view";
import { loadPlan } from "@/lib/billing/plan";
import { currentBillingMode } from "@/lib/billing/stripe";

// A parent's page for one child's plan: pay for Premium, change card or cancel (roadmap job A).
export default async function ParentPlanPage({ searchParams }: PageProps<"/parent/plan">) {
  const profile = await requireRole(["parent"]);
  const mode = currentBillingMode();
  if (mode === "off") notFound();
  const { student: id, paid } = await searchParams;
  const plan = typeof id === "string" ? await loadPlan(profile, id) : null;
  if (!plan) notFound();
  return (
    <SignedInShell profile={profile}>
      <Link href={`/parent?student=${plan.student.id}`} className="text-sm text-zinc-600">
        ← {plan.student.name}
      </Link>
      <div className="mt-2">
        <PlanView plan={plan} mode={mode} paid={paid === "1"} self={false} />
      </div>
    </SignedInShell>
  );
}
