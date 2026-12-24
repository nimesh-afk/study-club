import type { Metadata } from "next";
import { InviteShare } from "@/components/invite-share";
import { SubjectsForm } from "@/components/plan-forms";
import { SignedInShell } from "@/components/signed-in-shell";
import { requireRole } from "@/lib/auth";
import { COVERED, price } from "@/lib/billing/rules";
import { currentBillingMode } from "@/lib/billing/stripe";
import { showDate } from "@/lib/dates";
import { INVITE_REWARDS, MAX_REWARDS_PER_YEAR, REWARDS, REWARD_DAYS, STUDY_DAYS_NEEDED } from "@/lib/invites/rewards";
import { rewardDaysEnd, rewardsEarned } from "@/lib/invites/rewards-service";
import { inviteCodeFor } from "@/lib/invites/service";
import { createAdminClient } from "@/lib/supabase/admin";
import { BackLink } from "@/components/back-link";
import { chooseMySubjects } from "./actions";

export const metadata: Metadata = { title: "Invite a friend · Study Club" };

export default async function InvitePage() {
  const profile = await requireRole(["student"]);
  const admin = createAdminClient();
  const [code, until, earned] = await Promise.all([
    inviteCodeFor(profile.id),
    rewardDaysEnd(admin, profile.id),
    rewardsEarned(admin, profile.id),
  ]);
  // Already on Premium from the club: they have everything, so don't promise more.
  const hasEverything = profile.tier !== "free" && !until;
  const paid = hasEverything
    ? (await admin.from("subscriptions").select("status").eq("student_id", profile.id).eq("status", "active").maybeSingle()).data !== null
    : false;

  const { data: subjects } = until ? await admin.from("subjects").select("id, name").in("code", COVERED).order("name") : { data: null };
  const { data: enrolled } = until ? await admin.from("student_subjects").select("subject_id").eq("student_id", profile.id) : { data: null };
  const current = (enrolled ?? []).map((e) => e.subject_id as string);

  return (
    <SignedInShell profile={profile}>
      <BackLink href="/student">Home</BackLink>
      <h1 className="text-2xl font-semibold">Invite a friend</h1>
      <p className="mt-2 max-w-xl text-zinc-600">
        It works best with someone doing the same subjects. Send them your link, and they ask to join.
      </p>
      {code ? <InviteShare path={`/join/${code}`} /> : <p className="mt-4">Your link isn&apos;t ready. Please try again in a minute.</p>}

      {INVITE_REWARDS && (
        <section className="mt-6 max-w-xl rounded-xl bg-zinc-50 p-4">
          <h2 className="font-semibold">{hasEverything && !paid ? "What your friend gets" : "What you both get"}</h2>
          <ul className="mt-2 flex list-disc flex-col gap-2 pl-5">
            <li>
              <strong>Your friend:</strong> {REWARD_DAYS} days of every subject and the AI checks, from the day they start. Then they move to Free and keep their progress.
            </li>
            {hasEverything && !paid ? (
              <li>
                <strong>You:</strong> you already have everything, so there&apos;s nothing extra to add.
              </li>
            ) : (
              <>
                <li>
                  <strong>You:</strong> {paid ? `${price(REWARDS.study.creditCents)} off the next bill for your plan` : `${REWARDS.study.days} free days`}, if
                  your friend studies on {STUDY_DAYS_NEEDED} different days in their first {REWARD_DAYS}.
                </li>
                <li>
                  <strong>You:</strong> {paid ? `${price(REWARDS.paid.creditCents)} off the next bill` : `${REWARDS.paid.days} more free days`}, if your friend
                  goes on to pay for Premium.
                </li>
              </>
            )}
          </ul>
          {(!hasEverything || paid) && (
            <p className="mt-3 text-sm text-zinc-600">
              {earned > 0 && <strong className="text-zinc-900">Earned so far: {earned}. </strong>}
              Up to {MAX_REWARDS_PER_YEAR} rewards a year. It&apos;s added overnight. Your friend never has to pay to keep using Study Club.
              {currentBillingMode() !== "real" && " Premium isn't on sale yet, so that reward starts when it is."}
            </p>
          )}
        </section>
      )}

      {until && subjects && (
        <section id="subjects" className="mt-8 max-w-xl scroll-mt-4">
          <h2 className="text-lg font-semibold">Your subjects until {showDate(until)}</h2>
          <p className="mt-1 mb-4 text-sm text-zinc-600">After that you keep the one you&apos;ve studied most. Want a different one? Ask us with the Feedback button.</p>
          <SubjectsForm key={current.join()} studentId={profile.id} subjects={subjects} current={current} save={chooseMySubjects} />
        </section>
      )}

      <ul className="mt-6 flex max-w-xl list-disc flex-col gap-2 pl-5">
        <li>The person who runs Study Club says yes to each person, so it can take a day or two.</li>
        <li>They need to be 16 or over. If they&apos;re younger, a parent has to agree first.</li>
        <li>They won&apos;t see your progress, and you won&apos;t see theirs.</li>
        <li>Only send it to people you know. Don&apos;t post it publicly.</li>
      </ul>
    </SignedInShell>
  );
}
