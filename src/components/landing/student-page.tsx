// The public page for students (/try), passed on by word of mouth. It asks for
// nothing and saves nothing. Rules: docs/MARKETING.md.
import Link from "next/link";
import { JOINING_OPEN } from "@/lib/invites/rules";
import { NO_VARIANT } from "@/lib/marketing/config";
import { QuickQuiz } from "./quick-quiz";
import { ShareButton } from "./share-button";
import { VisitCounter } from "./visit-counter";

const GOOD_TO_KNOW = [
  ["Ten questions at a time", "Do one round or five. What you miss comes back soon, and what you know leaves you alone for longer."],
  ["Miss a day, lose nothing", "There's no streak to break. You pick up where you left off."],
  ["Parents don't see your answers", "If a parent is linked to your account, they see which days you studied, the quizzes you passed and the topics that need work. Not what you wrote."],
  ["Some marking is done by AI", "It marks short written answers, and it can be wrong. Flag any question that looks off and a person checks it."],
];

export function StudentPage({ display }: { display: string }) {
  const h2 = `${display} text-3xl leading-tight font-semibold text-balance sm:text-4xl`;
  const link = "underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]";
  return (
    <div className="flex-1 bg-white text-[17px] leading-relaxed text-[#18233a]">
      <VisitCounter page="/try" variant={NO_VARIANT} />
      <div className="bg-[#ffec80]">
        <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
          <span className={`${display} text-xl font-semibold`}>Study Club</span>
          <Link href="/login" className={`flex min-h-11 items-center ${link}`}>
            Log in
          </Link>
        </header>
        <section className="mx-auto grid w-full max-w-6xl gap-8 px-5 pt-4 pb-14 sm:px-8 lg:grid-cols-[1fr_1.15fr] lg:gap-16 lg:pt-10 lg:pb-20">
          <div>
            <h1 className={`${display} text-4xl leading-[1.1] font-semibold text-balance sm:text-5xl lg:text-[3.5rem]`}>
              Get it wrong. It&apos;ll be back.
            </h1>
            <p className="mt-4 max-w-md text-lg sm:text-xl">
              Study Club is practice for Year 12 that remembers what you don&apos;t. Try three questions. No sign-up.
            </p>
          </div>
          <div className="relative border border-[#d9c44a] bg-white py-6 pr-5 pl-10 sm:py-8 sm:pr-8 sm:pl-20">
            <div className="absolute inset-y-0 left-5 w-px bg-[#d9434f] sm:left-12" aria-hidden />
            <QuickQuiz display={display} />
          </div>
        </section>
      </div>

      <main>
        <section className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-8 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
          <h2 className={h2}>What it&apos;s like to use</h2>
          <dl className="max-w-2xl">
            {GOOD_TO_KNOW.map(([title, text]) => (
              <div key={title} className="border-t border-[#b9cbe6] py-5 first:border-t-0 first:pt-0">
                <dt className="text-lg font-semibold">{title}</dt>
                <dd className="mt-1">{text}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="border-t border-[#b9cbe6] bg-[#f4f8fd]">
          <div className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-6 px-5 py-16 sm:px-8 sm:py-20 lg:grid-cols-[1fr_1.6fr]">
            <h2 className={h2}>Want in?</h2>
            <div className="max-w-2xl">
              <p className="text-xl">Tell us your first name, email and subject, type the code we send you, and start.</p>
              <p className="mt-3">If you&apos;re 16 or over, you decide for yourself. Under 16, a parent or carer has to say yes first. If a friend sent you their own join link, use that one.</p>
              <div className="mt-6 flex flex-wrap gap-3">
                {JOINING_OPEN && (
                  <Link
                    href="/join"
                    className="inline-flex min-h-13 items-center bg-[#1d3c9e] px-6 text-lg font-semibold text-white outline-offset-2 hover:bg-[#162f7d] focus-visible:outline-2 focus-visible:outline-[#1d3c9e]"
                  >
                    Join
                  </Link>
                )}
                <ShareButton label="Send it to a friend" text="Try three questions:" path="/try?from=friend" />
              </div>
              <p className="mt-5 text-base text-[#5a6780]">
                This page doesn&apos;t ask for your name or save your answers.
              </p>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-[#b9cbe6]">
        <div className="mx-auto w-full max-w-6xl px-5 py-8 text-[#5a6780] sm:px-8">
          <p className="flex flex-wrap gap-x-6">
            <Link href="/help" className={`flex min-h-11 items-center ${link}`}>Help</Link>
            <Link href="/privacy" className={`flex min-h-11 items-center ${link}`}>Privacy and safety</Link>
            <Link href="/refunds" className={`flex min-h-11 items-center ${link}`}>Refunds and contact</Link>
            <Link href="/terms" className={`flex min-h-11 items-center ${link}`}>Terms</Link>
            <Link href="/" className={`flex min-h-11 items-center ${link}`}>For parents</Link>
          </p>
        </div>
      </footer>
    </div>
  );
}
