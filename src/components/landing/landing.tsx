// The public landing page. Every claim here must be true today and follow the
// rules in docs/MARKETING.md. The one result it's judged on: parents joining
// the Mentor waitlist.
import Link from "next/link";
import { SubjectSymbol } from "@/components/subject-look";
import { WAITLIST_SUBJECTS, type Variant } from "@/lib/marketing/config";
import { JOINING_OPEN } from "@/lib/invites/rules";
import { TryOne } from "./try-one";
import { VisitCounter } from "./visit-counter";
import { WaitlistForm } from "./waitlist-form";
import { WeeklyNote } from "./weekly-note";

const QUESTIONS = [
  {
    q: "When does the Mentor tier open?",
    a: "There's no date yet. We're using the waitlist to find out how many families want it and for which subjects. We'll tell you the price before you decide anything.",
  },
  {
    q: "Who will the mentors be?",
    a: "Real people, not AI, with a passion for teaching and at least 20 years of tutoring behind them. Each will take on no more than 20 students a year. Before any mentor meets a student, they'll need a current Working with Children Check, and parents will be able to read their notes.",
  },
  {
    q: "What does the AI do?",
    a: "It marks short written answers and explains what was missing. It's an AI, not a person, the app says so each time, and it can be wrong. Students can flag any question or answer that looks off, and a person looks at it.",
  },
  {
    q: "Will it raise my child's marks?",
    a: "We can't promise that, and we haven't run long enough to show results. What we can do is make regular practice easier to keep up, and easier for you to see.",
  },
  {
    q: "What happens to what I tell you here?",
    a: "We use it to plan the Mentor tier and to email you about it. We don't sell it or share it for advertising. You can leave the list at any time and your details are deleted.",
  },
];

// The ® is needed, but it shouldn't shout at headline size.
function Headline({ text }: { text: string }) {
  const [before, after] = text.split("®");
  return (
    <>
      {before}
      {after !== undefined && <sup className="-top-[1.1em] text-[0.4em] leading-none">®</sup>}
      {after}
    </>
  );
}

export function Landing({ variant, display }: { variant: Variant; display: string }) {
  const h2 = `${display} text-3xl leading-tight font-semibold text-balance sm:text-4xl`;
  const link = "underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]";
  return (
    <div className="flex-1 bg-white text-[17px] leading-relaxed text-[#18233a]">
      <VisitCounter page="/" variant={variant.id} />
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-4 sm:px-8">
        <span className={`${display} text-xl font-semibold`}>Study Club</span>
        <Link href="/login" className={`flex min-h-11 items-center ${link}`}>
          Log in
        </Link>
      </header>

      <main>
        <section className="mx-auto grid w-full max-w-6xl gap-12 px-5 pt-8 pb-20 sm:px-8 lg:grid-cols-[1.05fr_1fr] lg:items-center lg:gap-16 lg:pt-14">
          <div>
            <h1 className={`${display} text-4xl leading-[1.1] font-semibold text-balance sm:text-5xl lg:text-[3.5rem]`}>
              <Headline text={variant.headline} />
            </h1>
            <p className="mt-6 max-w-xl text-xl">{variant.intro}</p>
            <a
              href="#waitlist"
              className="mt-8 inline-flex min-h-13 items-center bg-[#1d3c9e] px-6 text-lg font-semibold text-white outline-offset-2 hover:bg-[#162f7d] focus-visible:outline-2 focus-visible:outline-[#1d3c9e]"
            >
              Join the mentor waitlist
            </a>
            <p className="mt-3 max-w-md text-base text-[#5a6780]">Free to join. The Mentor tier isn&apos;t open yet.</p>
          </div>
          <WeeklyNote className={display} />
        </section>

        <section className="border-t border-[#b9cbe6]">
          <div className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-6 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
            <h2 className={h2}>Who the mentors will be</h2>
            <div className="max-w-2xl text-xl">
              {/* Nimesh's promise to parents (19 Dec 2026). Don't change it in a test. */}
              <p>
                Real people with a passion for teaching. Every mentor will have been tutoring for at least 20 years, and will take on no
                more than 20 students a year.
              </p>
              <p className="mt-4 text-lg">
                Each one will need a current Working with Children Check before they meet a student, and you&apos;ll be able to read their
                notes.
              </p>
            </div>
          </div>
        </section>

        <section className="border-t border-[#b9cbe6] bg-[#f4f8fd]">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
            <div>
              <h2 className={h2}>What your child does between check-ins</h2>
              <ol className="mt-8 flex max-w-xl flex-col gap-6">
                {[
                  ["Takes a short quiz on one topic", "Every answer has to be right to pass. They can try again straight away, with new questions where there are enough."],
                  ["Reviews ten questions at a time", "Missed questions come back soon. Ones they know come back later and later, so practice goes where it's needed."],
                  ["Explains the topic in their own words", "Once they remember it, they teach it back. An AI checks what they covered and what they left out."],
                ].map(([title, text], i) => (
                  <li key={title} className="flex gap-5">
                    <span className={`${display} w-6 shrink-0 text-3xl leading-none font-semibold text-[#d9434f]`}>{i + 1}</span>
                    <div>
                      <h3 className="text-lg leading-snug font-semibold">{title}</h3>
                      <p className="mt-1">{text}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="self-start border border-[#b9cbe6] bg-white p-5 sm:p-8">
              <h2 className={`${display} mb-4 text-2xl font-semibold`}>Try one yourself</h2>
              <TryOne />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-8">
          <h2 className={`${h2} max-w-2xl`}>Seven Units 3 and 4 subjects, 17 to 20 topics in each</h2>
          <ul className="mt-8 grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {WAITLIST_SUBJECTS.map((s) => (
              <li key={s.code} className="flex items-center gap-3 border-b border-[#b9cbe6] py-4 text-lg font-medium">
                <SubjectSymbol code={s.code} />
                {s.name}
              </li>
            ))}
          </ul>
          <p className="mt-6 max-w-2xl">
            Topics follow the order of the study design. Parents get their own page showing study days, quizzes passed and which topics
            need work.
          </p>
        </section>

        <section className="border-t border-[#b9cbe6]">
          <div className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-8 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
            <h2 className={h2}>Who&apos;s behind it</h2>
            <div className="max-w-2xl border-l-2 border-[#d9434f] pl-6 text-xl">
              {/* Nimesh approves these words himself. Don't change them in a test. */}
              <p>
                I&apos;m Nimesh, a dad and an emergency doctor in Melbourne. I&apos;ve been mentoring Year 12 kids for the last 20
                years. I built Study Club for our own family&apos;s study club for the 2027 school year.
              </p>
              <p className="mt-4">
                An app can show a student what to practise. It can&apos;t notice that they&apos;ve had a rough week. That&apos;s why I want a
                real person in it, and why I&apos;m asking other parents first.
              </p>
            </div>
          </div>
        </section>

        <section id="waitlist" className="scroll-mt-4 border-t border-[#b9cbe6] bg-[#f4f8fd]">
          <div className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-8 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
            <div>
              <h2 className={h2}>Join the mentor waitlist</h2>
              <p className="mt-4">For parents and carers. Tell us the subjects and what would help, and we&apos;ll email you when places open.</p>
              <p className="mt-4">
                Please don&apos;t give us your child&apos;s name.{" "}
                <Link href="/privacy" className={link}>
                  How we look after your details
                </Link>
              </p>
            </div>
            <WaitlistForm variant={variant.id} />
          </div>
        </section>

        <section className="mx-auto grid w-full max-w-6xl gap-x-16 gap-y-8 px-5 py-20 sm:px-8 lg:grid-cols-[1fr_1.6fr]">
          <h2 className={h2}>Questions parents ask</h2>
          <div>
            {QUESTIONS.map(({ q, a }) => (
              <details key={q} className="group border-b border-[#b9cbe6]">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-3 text-lg font-semibold outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e] [&::-webkit-details-marker]:hidden">
                  {q}
                  <svg aria-hidden viewBox="0 0 16 16" className="h-4 w-4 shrink-0 text-[#1d3c9e]">
                    <path d="M2 8h12" stroke="currentColor" strokeWidth="2" />
                    <path d="M8 2v12" stroke="currentColor" strokeWidth="2" className="group-open:hidden" />
                  </svg>
                </summary>
                <p className="max-w-2xl pb-5">{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="border-t border-[#b9cbe6]">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 px-5 py-10 text-base text-[#5a6780] sm:px-8">
          <p className="flex flex-wrap gap-x-6">
            <Link href="/help" className={`flex min-h-11 items-center ${link}`}>Help</Link>
            <Link href="/privacy" className={`flex min-h-11 items-center ${link}`}>Privacy and safety</Link>
            <Link href="/refunds" className={`flex min-h-11 items-center ${link}`}>Refunds and contact</Link>
            <Link href="/terms" className={`flex min-h-11 items-center ${link}`}>Terms</Link>
            <Link href="/guides" className={`flex min-h-11 items-center ${link}`}>Guides for parents</Link>
            <Link href="/waitlist/leave" className={`flex min-h-11 items-center ${link}`}>Leave the waitlist</Link>
            {JOINING_OPEN && <Link href="/join" className={`flex min-h-11 items-center ${link}`}>Students: join</Link>}
            <Link href="/login" className={`flex min-h-11 items-center ${link}`}>Log in</Link>
          </p>
          <p className="max-w-3xl text-sm">
            VCE® is a registered trade mark of the Victorian Curriculum and Assessment Authority (VCAA). Study Club is independent. It
            isn&apos;t connected with or endorsed by the VCAA.
          </p>
        </div>
      </footer>
    </div>
  );
}
