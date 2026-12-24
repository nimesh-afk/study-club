import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignedInShell } from "@/components/signed-in-shell";
import { personSpendThisMonthCents } from "@/lib/ai/budget";
import type { Tier } from "@/lib/tiers";
import { TierForm } from "./tier-form";
import { showDate } from "@/lib/dates";
import { stillHasToAgree } from "@/lib/consent";
import { stillBilling } from "@/lib/billing/rules";
import { deleteOldRequests } from "@/lib/invites/service";
import { JoinRequests } from "./join-requests";
import { DeleteForm } from "./delete-form";
import { ExamQuestionsForm } from "./exam-questions-form";
import { LinksForm } from "./links-form";
import { SubjectsForm } from "./subjects-form";
import { InviteForm, type PersonOption } from "./invite-form";
import { TUTORS_OPEN } from "@/lib/tutors/rules";
import { BackLink } from "@/components/back-link";

const roleLabel: Record<PersonOption["role"], string> = {
  student: "Student",
  parent: "Parent",
  mentor: "Mentor",
  admin: "Admin",
  tutor: "Tutor",
};

export default async function PeoplePage() {
  const profile = await requireRole(["admin"]);

  await deleteOldRequests();
  // Normal session: RLS lets an admin read every profile and link.
  const supabase = await createClient();
  const [{ data: people }, { data: links }, { data: subjects }, { data: enrolments }, { data: requests }, { data: alerts }, { data: asking }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, display_name, role, year_level, tier, exam_questions, agrees_for_self, self_agreed_at")
      .order("role")
      .order("display_name"),
    supabase.from("student_links").select("student_id, linked_user_id, relationship"),
    supabase.from("subjects").select("id, name").order("name"),
    supabase.from("student_subjects").select("student_id, subject_id"),
    supabase.from("deletion_requests").select("student_id, requested_by, created_at"),
    supabase.from("safety_flags").select("student_id").is("reviewed_at", null),
    supabase.from("join_requests").select("id, display_name, email, year_level, subjects, invited_by, created_at").order("created_at"),
  ]);
  // Premium paid through Stripe (roadmap job A). Empty until the payments table exists.
  const { data: subscriptions } = await supabase
    .from("subscriptions")
    .select("student_id, payer_id, status, paid_until, ending, payment_failed_at, last_refund_at, last_dispute_at");
  // Invite rewards. Empty until that table exists.
  const [{ data: rewardDays }, { data: referrals }] = await Promise.all([
    supabase.from("reward_days").select("student_id, ends_at"),
    supabase.from("referrals").select("friend_id, inviter_id, friend_studied_at, friend_paid_at"),
  ]);
  const inviterOf = (id: string) => {
    const r = (referrals ?? []).find((x) => x.friend_id === id);
    return r ? `Invited by ${nameById.get(r.inviter_id) ?? "someone who has left"}${r.friend_studied_at ? ", has studied on enough days" : ""}${r.friend_paid_at ? ", has started paying" : ""}.` : null;
  };
  const subscriptionFor = (id: string) => (subscriptions ?? []).find((s) => s.student_id === id && stillBilling(s.status)) ?? null;
  const refundFor = (id: string) => (subscriptions ?? []).find((s) => s.student_id === id && s.last_refund_at)?.last_refund_at ?? null;
  const disputeFor = (id: string) => (subscriptions ?? []).find((s) => s.student_id === id && s.last_dispute_at)?.last_dispute_at ?? null;
  const enrolledIn = (id: string) => (enrolments ?? []).filter((e) => e.student_id === id).map((e) => e.subject_id);
  const subjectNames = (id: string) =>
    (subjects ?? []).filter((s) => enrolledIn(id).includes(s.id)).map((s) => s.name).join(", ");

  const nameById = new Map((people ?? []).map((p) => [p.id, p.display_name]));
  const linksFor = (id: string) =>
    (links ?? [])
      .filter((l) => l.student_id === id || l.linked_user_id === id)
      .map((l) =>
        l.student_id === id
          ? `${nameById.get(l.linked_user_id)} (${l.relationship})`
          : nameById.get(l.student_id),
      )
      .filter(Boolean)
      .join(", ");

  const aiCents = new Map(
    await Promise.all(
      (people ?? [])
        .filter((p) => p.role === "student")
        .map(async (p) => [p.id as string, await personSpendThisMonthCents(p.id)] as const),
    ),
  );
  const requestFor = (id: string) => {
    const r = (requests ?? []).find((x) => x.student_id === id);
    return r ? { by: nameById.get(r.requested_by) ?? "A parent", on: showDate(r.created_at) } : null;
  };
  const adults = (people ?? []).filter((p) => p.role === "parent" || p.role === "mentor" || (TUTORS_OPEN && p.role === "tutor"));
  const linksOf = (id: string) => (links ?? []).filter((l) => l.student_id === id);

  return (
    <SignedInShell profile={profile}>
      <BackLink href="/mentor">Back to mentor area</BackLink>
      <h1 className="text-2xl font-semibold">People</h1>
      <p className="mt-1 text-sm">
        <Link href="/mentor/tutors" className="inline-flex min-h-11 items-center text-zinc-600 underline hover:text-zinc-900">
          Tutors and their active students{TUTORS_OPEN ? "" : " (switched off)"}
        </Link>
      </p>

      <JoinRequests
        waiting={(asking ?? []).map(({ invited_by, created_at, ...r }) => ({
          ...r,
          by: nameById.get(invited_by) ?? "a student",
          on: showDate(created_at),
        }))}
      />

      <section className="mt-6">
        <h2 className="text-lg font-semibold">Add a person</h2>
        <p className="mb-4 mt-1 text-sm text-zinc-600">
          Only people added here can log in. Add parents and mentors first, then
          students, so you can link them.
        </p>
        <InviteForm people={(people ?? []) as PersonOption[]} subjects={subjects ?? []} tutorsOpen={TUTORS_OPEN} />
      </section>

      <section className="mt-10">
        <h2 className="mb-3 text-lg font-semibold">Members</h2>
        <ul className="divide-y divide-zinc-200 rounded-lg border border-zinc-200">
          {(people ?? []).map((p) => (
            <li key={p.id} className="px-4 py-3">
              <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <span className="font-medium">
                {p.display_name}
                {p.year_level ? <span className="text-zinc-500"> · Year {p.year_level}</span> : null}
              </span>
              <span className="text-sm text-zinc-600">
                {roleLabel[p.role as PersonOption["role"]]}
                {linksFor(p.id) ? ` · ${linksFor(p.id)}` : ""}
              </span>
              </div>
              {p.role === "student" && (
                <>
                  <p className="mt-1 text-sm">{subjectNames(p.id) || "No subjects yet: they won't see anything."}</p>
                  <SubjectsForm studentId={p.id} subjects={subjects ?? []} enrolled={enrolledIn(p.id)} />
                  {stillHasToAgree(p) && <p className="mt-1 text-sm text-zinc-600">Hasn&apos;t agreed yet: they&apos;ll be asked at their first log-in.</p>}
                  {!linksOf(p.id).some((l) => l.relationship === "mentor") && (
                    <p className="mt-1 text-sm text-amber-900">No mentor: only admins see this student&apos;s safety alerts.</p>
                  )}
                  <TierForm studentId={p.id} tier={p.tier as Tier} aiCents={aiCents.get(p.id) ?? 0} rewardUntil={(rewardDays ?? []).find((r) => r.student_id === p.id)?.ends_at ?? null} />
                  {inviterOf(p.id) && <p className="mt-1 text-sm text-zinc-600">{inviterOf(p.id)}</p>}
                  <PaymentNote subscription={subscriptionFor(p.id)} refundAt={refundFor(p.id)} disputeAt={disputeFor(p.id)} payer={nameById.get(subscriptionFor(p.id)?.payer_id ?? "") ?? null} />
                  <ExamQuestionsForm studentId={p.id} allowed={p.exam_questions} />
                  <LinksForm studentId={p.id} adults={adults} linked={linksOf(p.id).map((l) => l.linked_user_id)} />
                </>
              )}
              {(p.role === "student" || p.role === "parent") && (
                <DeleteForm
                  personId={p.id}
                  name={p.display_name}
                  isStudent={p.role === "student"}
                  openAlerts={(alerts ?? []).filter((a) => a.student_id === p.id).length}
                  request={requestFor(p.id)}
                />
              )}
            </li>
          ))}
        </ul>
      </section>
    </SignedInShell>
  );
}

// What Stripe last told us about a student's Premium, for the admin.
function PaymentNote({
  subscription,
  refundAt,
  disputeAt,
  payer,
}: {
  subscription: { status: string; paid_until: string | null; ending: boolean; payment_failed_at: string | null } | null;
  refundAt: string | null;
  disputeAt: string | null;
  payer: string | null;
}) {
  if (!subscription && !refundAt && !disputeAt) return null;
  return (
    <div className="mt-1 text-sm text-zinc-600">
      {subscription && (
        <p>
          Pays for Premium{payer ? ` (${payer})` : ""}: {subscription.status}
          {subscription.paid_until ? `, ${subscription.ending ? "ends" : "renews"} ${showDate(subscription.paid_until)}` : ""}
          {subscription.payment_failed_at ? `; payment failed ${showDate(subscription.payment_failed_at)}` : ""}. A tier you set here
          lasts until Stripe next tells us something changes.
        </p>
      )}
      {disputeAt && (
        <p className="text-red-800">
          Payment disputed, or reported to Stripe as possible fraud, {showDate(disputeAt)}. Answer it in Stripe: there&apos;s a time limit.
        </p>
      )}
      {refundAt && (
        <p className="text-amber-900">
          Refunded {showDate(refundAt)}. A refund doesn&apos;t change the tier or stop the plan. To end Premium now, cancel the
          subscription in Stripe.
        </p>
      )}
    </div>
  );
}
