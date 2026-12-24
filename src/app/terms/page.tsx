import { INVITE_REWARDS, MAX_REWARDS_PER_YEAR, REWARDS, REWARD_DAYS, STUDY_DAYS_NEEDED } from "@/lib/invites/rewards";
import Link from "next/link";
import { currentBillingMode } from "@/lib/billing/stripe";
import { ABN, CONTACT_EMAIL, GRACE_DAYS, SELLER, price } from "@/lib/billing/rules";
import { BackLink } from "@/components/back-link";

// Public terms of use. These are promises to families: change them only with Nimesh's yes.
// Keep them fair both ways (Australian unfair contract terms law): no changing the deal without
// notice, no "we're never responsible", and nothing that takes away consumer rights.
// If the app stops matching these words, fix one or the other in the same pull request.

export const metadata = { title: "Terms of use · Study Club" };

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <BackLink href="/">Study Club</BackLink>
      <h1 className="text-2xl font-semibold">Terms of use</h1>
      <p className="mt-1 text-sm text-zinc-600">Last updated 24 December 2026</p>

      <div className="mt-6 flex flex-col gap-6 leading-relaxed">
        <section>
          <h2 className="font-semibold">Who these terms are between</h2>
          <p className="mt-1">
            Study Club is run by {SELLER} (ABN {ABN}), called &quot;we&quot; here. &quot;You&quot; means anyone with an account:
            a student, a parent or carer, or a mentor. By using your account you agree to these terms. If you don&apos;t agree, please
            don&apos;t use it, and ask us to delete it.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Who can join</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Any student of 16 or over can join for themself. We may limit how many people join, and we may say no.</li>
            <li>A student under 16 needs a parent or carer to agree before they start, and to these terms for them. They email us, and we set up the account.</li>
            <li>You need to use your own email address and tell us your age group truthfully. If you&apos;re unsure about anything here, talk to an adult you trust first.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold">What Study Club is, and isn&apos;t</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>It&apos;s practice for VCE Units 3 and 4: quizzes, daily review and progress. It doesn&apos;t replace school, a teacher or the study design.</li>
            <li>We can&apos;t promise a mark, a study score or an ATAR.</li>
            <li>
              An AI marks some written answers and suggests what was missed. It can be wrong, and so can our questions. If something looks
              wrong, flag the question and check with your teacher.
            </li>
            <li>It isn&apos;t connected with or endorsed by the VCAA. VCE® is the VCAA&apos;s registered trade mark.</li>
            <li>
              It isn&apos;t an emergency or counselling service, and nobody watches it around the clock. Kids Helpline is{" "}
              <strong>1800 55 1800</strong>. In an emergency, call <strong>000</strong>.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold">Using it fairly</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>Keep your account to yourself, and don&apos;t share log-in codes. Tell us if you think someone else has got in.</li>
            <li>Don&apos;t use it to cheat, such as during a SAC or an exam. Follow your school&apos;s rules about AI.</li>
            <li>Don&apos;t copy, publish, share or sell our questions, answers or figures, or collect them with a program.</li>
            <li>Don&apos;t upload anything harmful, anything about other people&apos;s private lives, or anything you have no right to use.</li>
            <li>Don&apos;t try to break the app, get around its limits or see someone else&apos;s information.</li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold">Who owns what</h2>
          <p className="mt-1">
            What you write and upload stays yours. You let us store it, show it to the people named on our privacy page and send it to the AI
            for checking, only to run Study Club. The app and its questions belong to us or to the people who let us use them. You may use
            them for your own study.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Paying for Premium</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {currentBillingMode() !== "real" && <li>Premium isn&apos;t on sale yet. This is how it will work.</li>}
            <li>Premium is {price()} a month for each student, including GST. The plan page lists what it includes.</li>
            <li>
              <strong>It renews by itself each month</strong>, and the same card or account is charged, until whoever pays cancels. They can
              cancel at any time on the plan page.
            </li>
            <li>Only a parent or carer linked to the student, or a student of 16 or over who agreed for themself, can pay.</li>
            <li>
              If a payment fails, Premium stays on for {GRACE_DAYS} days while it&apos;s tried again. After that the account moves to Free
              until a payment goes through. Progress is kept.
            </li>
            <li>
              If the price is going up, we&apos;ll email whoever pays at least 30 days before, so they can cancel first.
            </li>
            <li>
              Cancelling and refunds are explained on{" "}
              <Link href="/refunds" className="underline">
                Refunds and contact
              </Link>
              , which is part of these terms.
            </li>
          </ul>
        </section>

        {INVITE_REWARDS && (
          <section>
            <h2 className="font-semibold">Rewards for inviting friends</h2>
            <ul className="mt-1 list-disc space-y-1 pl-5">
              <li>A student who joins from a friend&apos;s link gets {REWARD_DAYS} days of Premium from the day they start. Then the account moves to Free and keeps its progress.</li>
              <li>
                A student of any age can earn two rewards for each friend they invite:
                <ul className="mt-1 list-disc space-y-1 pl-5">
                  <li>
                    {REWARDS.study.days} days of Premium when the friend has studied on {STUDY_DAYS_NEEDED} different days in their first {REWARD_DAYS}, and
                  </li>
                  <li>
                    {REWARDS.paid.days} days of Premium when someone starts paying for the friend&apos;s Premium, once the first payment has gone
                    through and hasn&apos;t been refunded.
                  </li>
                </ul>
              </li>
              <li>
                If someone already pays for the student&apos;s own Premium, they get {price(REWARDS.study.creditCents)} or {price(REWARDS.paid.creditCents)} off
                the next bill instead of days. Someone whose Premium is free from us already has everything, so nothing is added.
              </li>
              <li>At most {MAX_REWARDS_PER_YEAR} rewards for each student in a calendar year. Nobody has to buy anything: a friend can stay on Free.</li>
              <li>
                Premium from an invite includes less AI checking each month than Premium that&apos;s paid for. Rewards can&apos;t be sold, given to
                someone else or swapped for cash.
              </li>
              <li>
                We may refuse a reward for made-up accounts or links posted publicly. We may change or stop rewards, but you keep any you&apos;ve
                already earned, and friends who have already joined still count.
              </li>
            </ul>
          </section>
        )}

        <section>
          <h2 className="font-semibold">Changes, and closing an account</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>You can leave at any time and ask us to delete your account.</li>
            <li>
              We may pause or close an account that seriously or repeatedly breaks these terms, or if we need to keep someone safe. We&apos;ll
              say why, unless that would put someone at risk, and you can ask us to look again.
            </li>
            <li>
              We may change or stop parts of the app. If we take away something important from Premium, or close Study Club, we&apos;ll email
              whoever pays at least 30 days before where we can.
            </li>
            <li>If we close a paid account or stop Premium, we refund the days that were paid for and not used.</li>
            <li>
              If we change these terms in a way that matters to you, we&apos;ll email you at least 30 days before. If you don&apos;t agree,
              you can leave before the change, and we&apos;ll refund any days paid for after that.
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold">If something goes wrong</h2>
          <p className="mt-1">
            The app will sometimes be down or have faults, and we&apos;ll fix them as soon as we reasonably can. Our services come with
            guarantees under the Australian Consumer Law, such as being provided with due care and skill. Nothing in these terms takes away
            those rights, or limits what we owe you if we don&apos;t meet them.
          </p>
          <p className="mt-2">
            Please email us first at{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="break-words underline">
              {CONTACT_EMAIL}
            </a>{" "}
            so we can try to put it right. You can also contact Consumer Affairs Victoria at any time. The law of Victoria, Australia applies
            to these terms.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Your information</h2>
          <p className="mt-1">
            Our{" "}
            <Link href="/privacy" className="underline">
              privacy and safety page
            </Link>{" "}
            says what we keep, who sees it and how to have it deleted.
          </p>
        </section>
      </div>
    </main>
  );
}
