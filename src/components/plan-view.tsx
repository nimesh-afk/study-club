import Link from "next/link";
import { CONTACT_EMAIL, SELLER, givesAccess, price } from "@/lib/billing/rules";
import type { BillingMode } from "@/lib/billing/rules";
import type { Plan } from "@/lib/billing/plan";
import { showDate } from "@/lib/dates";
import { TIER_RULES } from "@/lib/tiers";
import { CancelForm, PayButton, PortalButton, SubjectsForm } from "./plan-forms";

// One student's plan, for a linked parent or for a student of 16+ who pays for themself.
// The wording here needs Nimesh's yes before real families see it (roadmap job A).
export function PlanView({ plan, mode, paid, self }: { plan: Plan; mode: BillingMode; paid: boolean; self: boolean }) {
  const { student, live } = plan;
  const until = live?.paid_until ? showDate(live.paid_until) : null;
  const premiumNow = live ? givesAccess(live.status, live.payment_failed_at) : false;
  const whose = self ? "Your" : `${student.name}'s`;

  return (
    <>
      <h1 className="text-2xl font-semibold">{whose} plan</h1>
      <p className="mt-1 text-zinc-600">
        Now on <strong>{TIER_RULES[student.tier].label}</strong>
        {live && until && premiumNow ? (live.ending ? `, ending ${until}` : `, renews ${until}`) : ""}
      </p>
      {mode === "test" && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <strong>Test mode.</strong> Nothing is really charged, and real cards don&apos;t work.
        </p>
      )}
      {paid && !live && (
        <p role="status" className="mt-4 rounded-xl border border-green-200 bg-green-50 p-4">
          Thank you. The payment is going through, which can take a minute. Refresh this page to see the plan.
        </p>
      )}
      {live && live.status !== "active" && live.status !== "trialing" && (
        <p role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          {premiumNow
            ? "The last payment didn't go through. Stripe will try the card again; please check it below. Premium stays on for a few days meanwhile."
            : "The last payment didn't go through, so the account is on Free for now. Progress is kept. Please check the card below: Premium comes back once a payment goes through."}
        </p>
      )}

      {live && !plan.isPayer ? (
        <p className="mt-6">Someone else pays for this plan, so only they can change it.</p>
      ) : live ? (
        <div className="mt-6 flex flex-col gap-8">
          {premiumNow && student.tier === "premium" && (
            <SubjectsForm key={plan.enrolled.join()} studentId={student.id} subjects={plan.covered} current={plan.enrolled} />
          )}
          <PortalButton studentId={student.id} />
          <CancelForm studentId={student.id} ending={live.ending} until={until} />
        </div>
      ) : student.tier !== "free" && plan.rewardUntil ? (
        <p className="mt-6">
          Premium is included until {showDate(plan.rewardUntil)}, as part of inviting friends, so there&apos;s nothing to pay before then. After that
          the account moves to Free, with one subject. Progress is kept.
        </p>
      ) : student.tier !== "free" ? (
        <p className="mt-6">This plan already includes everything, so there&apos;s nothing to pay.</p>
      ) : paid || !plan.canPay ? null : (
        <div className="mt-6">
          <h2 className="text-lg font-semibold">Premium: {price()} a month, including GST</h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>Every subject below, for one student, at no extra cost.</li>
            <li>An AI checks written answers in the daily review and explains what was missed.</li>
            <li>&quot;Teach this topic&quot;: {self ? "you explain" : "your child explains"} a topic and the AI checks it against the course.</li>
          </ul>
          <h3 className="mt-4 font-medium">Subjects Premium covers (VCE Units 3/4 only)</h3>
          <ul className="mt-1 list-disc pl-5">
            {plan.covered.map((s) => (
              <li key={s.id}>{s.name}</li>
            ))}
          </ul>
          <p className="mt-4 mb-3 text-sm text-zinc-600">
            {price()} a month in Australian dollars, including GST, renewing each month until it&apos;s cancelled. Cancel here any time and keep Premium
            until the end of the month that&apos;s been paid for. Going back to Free never deletes progress.
          </p>
          <p className="mb-3 text-sm text-zinc-600">
            By paying you agree to the{" "}
            <Link href="/terms" className="underline">
              terms of use
            </Link>
            .
          </p>
          <PayButton studentId={student.id} />
        </div>
      )}
      <p className="mt-8 text-sm text-zinc-600">
        Sold by {SELLER}. Payments are handled by Stripe, and we never see or keep card numbers.{" "}
        <Link href="/refunds" className="underline">
          Cancelling and refunds
        </Link>
        . Questions: <a href={`mailto:${CONTACT_EMAIL}`} className="break-words underline">{CONTACT_EMAIL}</a>
      </p>
    </>
  );
}
