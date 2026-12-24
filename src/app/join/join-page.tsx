import type { Metadata } from "next";
import { Bitter } from "next/font/google";
import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/billing/rules";
import { INVITE_REWARDS, REWARD_DAYS, STUDY_DAYS_NEEDED } from "@/lib/invites/rewards";
import { JOINING_OPEN, subjectsOnJoining } from "@/lib/invites/rules";
import { studentBehind } from "@/lib/invites/service";
import { JoinForm } from "./join-form";

const bitter = Bitter({ subsets: ["latin"], weight: ["600"] });

export const joinMetadata: Metadata = {
  title: "Join Study Club",
  description: "Practice for Year 12 that remembers what you don't.",
  robots: { index: false },
  openGraph: { title: "Join Study Club", description: "Practice for Year 12 that remembers what you don't.", images: [] },
};

// The join page, from a friend's link (code) or without one. It never says whose link it is.
export async function JoinPage({ code }: { code: string | null }) {
  const invited = code !== null;
  const works = !invited || (await studentBehind(code)) !== null;
  const link = "underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]";
  return (
    <div className="flex-1 bg-[#ffec80] text-[17px] leading-relaxed text-[#18233a]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
        <span className={`${bitter.className} text-xl font-semibold`}>Study Club</span>
        <Link href="/login" className={`flex min-h-11 items-center ${link}`}>
          Log in
        </Link>
      </header>
      <main className="mx-auto grid w-full max-w-5xl gap-8 px-5 pt-4 pb-16 sm:px-8 lg:grid-cols-[1fr_1.2fr] lg:gap-16 lg:pt-10">
        <div>
          <h1 className={`${bitter.className} text-4xl leading-[1.1] font-semibold text-balance sm:text-5xl`}>
            {!works ? "This link doesn't work" : invited ? "Your friend wants you in" : "Join Study Club"}
          </h1>
          {works ? (
            <>
              <p className="mt-4 max-w-md text-lg">
                Study Club is practice for Year 12 that remembers what you don&apos;t. Get something wrong and it comes back until you know it.
              </p>
              <ul className="mt-5 flex max-w-md list-disc flex-col gap-2 pl-5">
                {invited && INVITE_REWARDS ? (
                  <li>
                    Your first {REWARD_DAYS} days have every subject and the AI checks, free. After that you keep one subject free, and all your
                    progress. Nobody asks for a card.
                  </li>
                ) : (
                  <li>One subject is free: its quizzes, daily review and progress. Nobody asks for a card.</li>
                )}
                <li>No streaks to lose if you miss a day.</li>
                <li>AI marks some written answers, and it can be wrong.</li>
              </ul>
              {invited && INVITE_REWARDS && (
                <p className="mt-5 max-w-md text-base">
                  Your friend may get free days if you study on {STUDY_DAYS_NEEDED} different days in your first {REWARD_DAYS}, and more if you go on to pay
                  for Premium. You never have to. They see that a reward arrived, not your progress or answers.
                </p>
              )}
              <p className="mt-5 max-w-md text-base">
                Under 16? A parent or carer has to say yes first. Show them{" "}
                <Link href="/privacy" className={link}>
                  how we look after your details
                </Link>
                , then ask them to email{" "}
                <a href={`mailto:${CONTACT_EMAIL}`} className={`break-words ${link}`}>
                  {CONTACT_EMAIL}
                </a>
                .
              </p>
            </>
          ) : (
            <p className="mt-4 max-w-md text-lg">
              Part of it may be missing. Ask your friend to send it again, or{" "}
              <Link href="/join" className={link}>
                join without it
              </Link>
              .
            </p>
          )}
        </div>
        {works && (
          <div className="border border-[#d9c44a] bg-white p-5 sm:p-8">
            {JOINING_OPEN ? (
              <JoinForm code={code} oneSubject={subjectsOnJoining(invited) === 1} display={bitter.className} />
            ) : (
              <p>Study Club isn&apos;t taking new students right now. Try again in a few weeks.</p>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
