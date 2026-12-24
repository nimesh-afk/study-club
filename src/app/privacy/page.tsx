import { INVITE_REWARDS, REWARD_DAYS, STUDY_DAYS_NEEDED } from "@/lib/invites/rewards";
import { UNFINISHED_DAYS } from "@/lib/invites/rules";
import Link from "next/link";
import { ABN, CONTACT_EMAIL } from "@/lib/billing/rules";
import { currentBillingMode } from "@/lib/billing/stripe";
import { PUBLIC_PAGES_OPEN } from "@/lib/marketing/config";
import { BackLink } from "@/components/back-link";

// Public privacy page (CLAUDE.md 6.3). Anyone can read it, logged in or not.
// Keep it in plain words, and update it whenever what we collect changes.

export const metadata = { title: "Privacy · Study Club" };

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-2xl flex-1 px-4 py-10">
      <BackLink href="/">Study Club</BackLink>
      <h1 className="text-2xl font-semibold">Privacy and safety</h1>
      <p className="mt-1 text-sm text-zinc-600">Last updated 24 December 2026</p>

      <div className="mt-6 flex flex-col gap-6 leading-relaxed">
        <section>
          <h2 className="font-semibold">Who we are</h2>
          <p className="mt-1">
            Study Club is a small study app for VCE students, run by Geval Pty Ltd (ABN {ABN}), trading as
            Study Club.
            Students of 16 or over can join by themselves, and agree before they start. For anyone younger, a parent or guardian
            agrees first, and the club admin sets up the account. Most of our students are under 18.
            {PUBLIC_PAGES_OPEN && " Our front page and guides are public, and parents can join a waitlist there."}
          </p>
        </section>

        <section>
          <h2 className="font-semibold">What we keep</h2>
          <ul className="mt-1 list-disc pl-5">
            <li>Your email address (to send you a log-in code), a display name, your role and, for students, your year level, subjects and plan (what your account includes).</li>
            <li>
              Your study progress: which topics you&apos;ve started, checkpoint quiz answers and scores, and your daily
              review history (which questions, when, and how you rated them), and how long answers took. From these the app works out how hard each
              question is, and a rating for each student in each subject.
            </li>
            <li>
              Photos of handwritten notes, if a student sends them. These are deleted 30 days after they&apos;ve been
              checked; only the result (which key points were covered) is kept.
            </li>
            <li>
              What a student writes when they explain a topic. The text, and the AI&apos;s comments on it, are deleted
              30 days later; only the result (which key points were covered) is kept. If a student speaks instead of
              typing, their own device turns the speech into text under its own settings (some devices send speech to
              their maker to do this). The app never receives a recording.
            </li>
            <li>
              Questions a student flags as wrong or confusing: the reason, any note they write, and a mentor&apos;s reply.
              These are kept while the student is in the club, unless you ask us to delete them.
            </li>
            <li>
              Feedback you send about the app, and the replies to it. With it we keep which page you were on, the name of what you
              tapped and where it was on the screen, your screen size, and your type of device and browser. We don&apos;t take a
              picture of your screen. It&apos;s all kept while you&apos;re in the club,
              unless you ask us to delete it.
            </li>
            <li>
              Safety alerts. If the AI thinks something a student wrote may show they&apos;re upset or unsafe, we keep that there was an
              alert, which part of the app it came from, when, and who followed it up.
            </li>
          </ul>
          <p className="mt-2">
            Where we haven&apos;t given a time, we keep it for as long as the account is open, and it goes when the account is deleted.
          </p>
          <p className="mt-2">
            If you fill in the form to join, we keep the first name, email, year level and subjects you give us, when you asked, and
            whose link it was if a friend sent you one. Only the club admin can see them. When you type the code we email you, they become
            your account. If you don&apos;t, they&apos;re deleted after {UNFINISHED_DAYS} days.
          </p>
          {INVITE_REWARDS && (
            <p className="mt-2">
              If you join from a friend&apos;s link, we also keep who invited you, when you started, whether you studied on{" "}
              {STUDY_DAYS_NEEDED} different days in your first {REWARD_DAYS}, and when someone started paying for your Premium, because those can
              earn your friend a reward. They see how many rewards they&apos;ve earned, not names, progress or answers, though they may be able to
              work out that it was you, and so that you&apos;ve been studying or have a paid plan. We keep this until
              your account is deleted. If the reward is money off a paid plan, we send Stripe a code number for it, not your details.
            </p>
          )}
          <p className="mt-2">
            We don&apos;t save what a student types for a written answer in the daily review. If they ask the AI to check
            it, the answer is sent to the AI, and we keep only that a check was made, when, and what it cost.
          </p>
          <p className="mt-2">
            We don&apos;t collect dates of birth, addresses, phone numbers, school ID numbers or photos of people. We
            don&apos;t use advertising, analytics or tracking tools, and we never sell your information, or share it for advertising. The
            companies that help us run the app are named below.
          </p>
        </section>

        {PUBLIC_PAGES_OPEN && (
          <section>
            <h2 className="font-semibold">If you visit our public pages or join the waitlist</h2>
            <ul className="mt-1 list-disc pl-5">
              <li>
                <strong>The Mentor waitlist is for parents and carers.</strong> We keep your email, your child&apos;s year level, the
                subjects you choose, your answers to the optional questions, which of our pages and links brought you here, and when you
                agreed to be emailed. We don&apos;t ask for your child&apos;s name.
              </li>
              <li>
                We use it to plan the Mentor tier and to email you about it, and for nothing else. Only the club admin can see it. It&apos;s
                deleted when you{" "}
                <Link href="/waitlist/leave" className="underline">
                  leave the waitlist
                </Link>
                , or after 12 months.
              </li>
              <li>
                We count how many people visit our public pages, and which kind of site they came from, as daily totals. There are no
                cookies and no outside tracking. To count a visit once, your browser tab remembers it until you close the tab. To show
                you the same wording each time, the app uses your internet address and browser type for a moment, and doesn&apos;t save them.
              </li>
            </ul>
          </section>
        )}

        <section>
          <h2 className="font-semibold">Who can see it</h2>
          <ul className="mt-1 list-disc pl-5">
            <li>Students see their own work and their own rating, never anyone else&apos;s.</li>
            <li>Mentors linked to a student see that student&apos;s answers, flagged questions, explanations, notes photos and progress, and how
              their linked students&apos; ratings compare.</li>
            <li>
              Parents linked to a student see a progress summary (topic stages, quizzes passed, how many questions were
              right in each topic and each part of it, and how much daily review was done), not the student&apos;s answers, flagged questions, explanations, notes or rating.
            </li>
            <li>Only you and the club admin see the feedback you send about the app. It isn&apos;t sent to the AI.</li>
            <li>Mentors linked to a student, and the club admin, see that student&apos;s safety alerts. The app doesn&apos;t show them to parents.</li>
            <li>The club admin can see everything, to run the app.</li>
            <li>
              If you email us for help, the club admin and our AI assistant can read it (see below).
            </li>
          </ul>
        </section>

        <section>
          <h2 className="font-semibold">How AI is used</h2>
          <p className="mt-1">
            Some checking is done by an AI, not a person: checking notes photos and written explanations against a
            topic&apos;s key points, marking short written answers in checkpoint quizzes, and, when a student asks for it, checking a
            written answer in the daily review and explaining it. Mentors can change the AI&apos;s decisions about notes. In
            the daily review the student always decides their own rating.
          </p>
          <p className="mt-2">
            The AI is Claude, made by Anthropic. When something needs checking, we send Anthropic the question, the
            answer, explanation or notes photo, and the marking guide, but never your name or email. Anthropic may process this
            outside Australia. Under Anthropic&apos;s commercial terms, it isn&apos;t used to train their models.
          </p>
          <p className="mt-2">
            If you email us for help, an AI assistant (Claude) reads your email, with your name and address, and usually writes the
            reply. This happens in the club admin&apos;s own Claude account, not through the service described above. The setting that
            lets Anthropic use those emails to train its models is switched off.
          </p>
          <p className="mt-2">
            The assistant passes safety worries, refunds and account deletions to a person, and you can always ask for a person. We
            keep the email in our mailbox, run by Google, for up to 12 months, unless you ask us to delete it sooner.
          </p>
        </section>

        {currentBillingMode() !== "off" && (
          <section>
            <h2 className="font-semibold">Paying for Premium</h2>
            <p className="mt-1">
              A parent, or a student of 16 or over who agreed for themself, can pay for Premium on a page run by Stripe, a payments
              company, which may process details outside Australia. We send Stripe the payer&apos;s email and code numbers for the
              accounts, but never the student&apos;s name or work. Stripe also asks for the payer&apos;s
              address, to work out GST. Card details go straight to Stripe: we never see or keep them. We keep
              whether Premium is paid for, until when, whether a payment failed or was refunded, and Stripe&apos;s reference numbers.
              Deleting an account stops its payments. Stripe keeps its own payment records, even after an account here is deleted.
            </p>
          </section>
        )}

        <section>
          <h2 className="font-semibold">Where it&apos;s stored</h2>
          <p className="mt-1">
            The app and its database run in Sydney (Vercel and Supabase). Log-in emails are sent through Resend,
            which handles your email address outside Australia. Emails to and from us are kept by Google, which may store them outside
            Australia too.
            Files such as notes photos are kept in private storage that only the people above can open.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Keeping students safe</h2>
          <p className="mt-1">
            The AI only helps with schoolwork and is told to keep everything age-appropriate. If a student&apos;s
            answer suggests they may be upset or unsafe, the app shows them where to get help and puts an alert
            on their mentor&apos;s and the club admin&apos;s page, so an adult can check in. Nobody watches those pages around the clock, so
            an alert may not be seen straight away.
          </p>
          <p className="mt-2">
            If you need to talk to someone: Kids Helpline <strong>1800 55 1800</strong> (free, any time), Lifeline{" "}
            <strong>13 11 14</strong>. In an emergency, call <strong>000</strong>.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Seeing, fixing or deleting your information</h2>
          <p className="mt-1">
            Email{" "}
            <a href={`mailto:${CONTACT_EMAIL}`} className="break-words underline">
              {CONTACT_EMAIL}
            </a>
            , or ask your mentor or the club admin, to see what we hold about you or your child, to correct it, or to have it deleted.
            We&apos;ll answer within 30 days. Parents can ask on behalf of their child. On their own page, parents can also download their child&apos;s
            account details and progress, and ask for the account to be deleted. The club admin then deletes it, with the
            student&apos;s progress, answers, explanations, notes photos and feedback. If there&apos;s a safety alert nobody has followed up, we do that first. We keep what the AI cost us, with nothing
            that says who it was for.
          </p>
        </section>

        <section>
          <h2 className="font-semibold">Questions and complaints</h2>
          <p className="mt-1">
            If you&apos;re worried about how we&apos;ve handled your information, email us at the address above and say what happened. You can
            ask for a person to read it. We&apos;ll answer within 30 days. If you&apos;re not happy with our answer, you can contact the{" "}
            <a href="https://www.oaic.gov.au/privacy/privacy-complaints" className="underline">
              Office of the Australian Information Commissioner
            </a>
            , who can tell you whether they can look into it.
          </p>
        </section>
      </div>
    </main>
  );
}
