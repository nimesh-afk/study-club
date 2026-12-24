import Link from "next/link";
import type { ReactNode } from "react";
import type { Profile } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { FeedbackButton } from "@/components/feedback-button";
import { paysForSelf } from "@/lib/billing/rules";
import { currentBillingMode } from "@/lib/billing/stripe";

const roleLabel: Record<Profile["role"], string> = {
  student: "Student",
  mentor: "Mentor",
  parent: "Parent",
  admin: "Admin",
  tutor: "Tutor",
};

// Header + page frame for everyone who is logged in.
export function SignedInShell({
  profile,
  wide = false,
  children,
}: {
  profile: Profile;
  wide?: boolean; // for a board that needs the whole screen
  children: ReactNode;
}) {
  const feedbackHref = profile.role === "admin" ? "/mentor/feedback" : "/feedback";
  return (
    <div className="flex flex-1 flex-col">
      <header className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 py-3">
        <nav className="flex shrink-0 items-center gap-4">
          {/* "/" sends each person to their own home page. */}
          <Link href="/" className="font-semibold">
            Study Club
          </Link>
          {profile.role === "admin" && (
            <Link href="/mentor/people" className="text-sm text-zinc-600 hover:text-zinc-900">
              People
            </Link>
          )}
        </nav>
        <div className="flex min-w-0 items-center gap-3 text-sm">
          <span className="truncate text-zinc-600">
            {profile.display_name}
            {/* No room for the role on a phone. */}
            <span className="hidden sm:inline"> · {roleLabel[profile.role]}</span>
          </span>
          <form action={signOut}>
            <button
              type="submit"
              className="rounded-md border border-zinc-300 px-3 py-1.5 whitespace-nowrap"
            >
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className={`mx-auto w-full flex-1 px-4 py-8 ${wide ? "max-w-7xl" : "max-w-3xl"}`}>{children}</main>
      <footer className="border-t border-zinc-200 px-4 pt-4 pb-20 text-center text-sm text-zinc-600">
        <Link href="/help" className="hover:text-zinc-900">
          Help
        </Link>
        {" · "}
        <Link href="/privacy" className="hover:text-zinc-900">
          Privacy and safety
        </Link>
        {" · "}
        <Link href="/refunds" className="hover:text-zinc-900">
          Refunds and contact
        </Link>
        {" · "}
        <Link href="/terms" className="hover:text-zinc-900">
          Terms
        </Link>
        {" · "}
        <Link href={feedbackHref} className="hover:text-zinc-900">
          {profile.role === "admin" ? "Feedback board" : "Your feedback"}
        </Link>
        {/* Only students of 16+ who agreed for themselves can pay for themselves. A plain link, not an advert. */}
        {profile.role === "student" && paysForSelf(profile) && currentBillingMode() !== "off" && (
          <>
            {" · "}
            <Link href="/student/plan" className="hover:text-zinc-900">
              Your plan
            </Link>
          </>
        )}
      </footer>
      <FeedbackButton isStudent={profile.role === "student"} listHref={feedbackHref} />
    </div>
  );
}
