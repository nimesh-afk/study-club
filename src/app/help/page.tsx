import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/billing/rules";
import { currentBillingMode } from "@/lib/billing/stripe";
import { HelpSearch } from "./help-search";

// Public, so someone who can't log in can still read it.
export const metadata = { title: "Help · Study Club", description: "Answers about logging in, studying, payments and privacy." };

export default function HelpPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <Link href="/" className="text-sm text-zinc-600">
        ← Study Club
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Help</h1>
      <HelpSearch onSale={currentBillingMode() === "real"} />

      <section id="contact" className="mt-10 rounded-xl border border-zinc-200 p-4 leading-relaxed">
        <h2 className="font-semibold">Still stuck?</h2>
        <p className="mt-1">
          Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}?subject=Study%20Club%20help`} className="break-words underline">
            {CONTACT_EMAIL}
          </a>{" "}
          from the address you log in with, and say what happened. An AI assistant reads and answers most emails. Ask for a person if
          you&apos;d rather have one.
        </p>
        <p className="mt-2">Please don&apos;t send log-in codes, card numbers or schoolwork.</p>
      </section>

      <section className="mt-4 rounded-xl border border-zinc-200 p-4 leading-relaxed">
        <h2 className="font-semibold">If you&apos;re upset or don&apos;t feel safe</h2>
        <p className="mt-1">
          We don&apos;t read emails straight away. Talk to an adult you trust, or call Kids Helpline on{" "}
          <a href="tel:1800551800" className="font-semibold whitespace-nowrap underline">1800 55 1800</a> (free, any time) or Lifeline on{" "}
          <a href="tel:131114" className="font-semibold whitespace-nowrap underline">13 11 14</a>. In an emergency, call{" "}
          <a href="tel:000" className="font-semibold underline">000</a>.
        </p>
      </section>
    </main>
  );
}
