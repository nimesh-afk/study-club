import Link from "next/link";
import { currentBillingMode } from "@/lib/billing/stripe";
import { ABN, CONTACT_EMAIL, SELLER, price } from "@/lib/billing/rules";
import { BackLink } from "@/components/back-link";

// Public page: how to cancel, when money comes back, and how to reach us. Anyone can read it.
// The refund rule is a promise to families: change it only with Nimesh's yes. Australian consumer
// law still applies whatever this says, so never write "no refunds" without the exceptions.

export const metadata = { title: "Refunds and contact · Study Club" };

export default function RefundsPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <BackLink href="/">Study Club</BackLink>
      <h1 className="text-2xl font-semibold">Refunds and contact</h1>
      <p className="mt-1 text-sm text-zinc-600">Last updated 24 December 2026</p>

      <div className="mt-6 flex flex-col gap-6 leading-relaxed">
        <section id="contact">
          <h2 className="font-semibold">Contact us</h2>
          <p className="mt-1">
            Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="break-words underline">
              {CONTACT_EMAIL}
            </a>{" "}
            about payments, refunds, your account or anything else. An AI assistant answers most emails; ask for a person if you&apos;d
            rather have one. Quick answers are on the{" "}
            <Link href="/help" className="underline">
              help page
            </Link>
            . Study Club is run by {SELLER} (ABN {ABN}).
          </p>
          <p className="mt-2">
            We don&apos;t read emails straight away, so please don&apos;t use this for urgent help. Kids Helpline is{" "}
            <strong>1800 55 1800</strong> (free, any time) and Lifeline is <strong>13 11 14</strong>. In an emergency, call{" "}
            <strong>000</strong>.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">What Premium costs</h2>
          <p className="mt-1">
            {price()} a month for each student, in Australian dollars and including GST. It renews each month until it&apos;s cancelled.
            {currentBillingMode() !== "real" && " Premium isn't on sale yet."}
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Cancelling</h2>
          <p className="mt-1">
            Whoever pays can cancel at any time on the plan page, with no fee. Premium stays on until the end of the month
            that&apos;s been paid for, and nothing more is charged. The account then moves to Free, and progress is kept.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Refunds</h2>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            <li>
              <strong>If we charge you by mistake</strong>, such as twice for the same month or after you&apos;ve cancelled, we
              refund that charge in full.
            </li>
            <li>
              <strong>If something is wrong with Premium</strong>, tell us. We&apos;ll fix it for free within a reasonable time. If we
              can&apos;t, or the problem is a major one, you can cancel straight away and get a refund for what you didn&apos;t get.
            </li>
            <li>
              <strong>If you change your mind</strong>, you can cancel, but we don&apos;t refund the month that&apos;s already started.
            </li>
          </ul>
          <p className="mt-2">
            To ask for a refund, email us from the address you log in with and say what happened. Refunds go back to the card or
            account that paid.
          </p>
          <p className="mt-2">
            Nothing here takes away your rights under the Australian Consumer Law.
          </p>
        </section>
      </div>
    </main>
  );
}
