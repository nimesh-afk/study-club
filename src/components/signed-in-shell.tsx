import Link from "next/link";
import type { ReactNode } from "react";
import type { Profile } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { BackLink } from "@/components/back-link";
import { TabBar } from "@/components/tab-bar";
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

// Header + page frame for everyone who is logged in. On a phone there's a tab bar at the bottom.
// `focus`: a page with one job (a quiz, a review question). On a phone its header is only the way
// back and Feedback, and there's no tab bar or footer, so the question gets the screen.
export function SignedInShell({
  profile,
  wide = false,
  focus,
  children,
}: {
  profile: Profile;
  wide?: boolean; // for a board that needs the whole screen
  focus?: { href: string; label: string }; // where "back" goes
  children: ReactNode;
}) {
  const feedbackHref = profile.role === "admin" ? "/mentor/feedback" : "/feedback";
  const feedback = (
    <FeedbackButton isStudent={profile.role === "student"} listHref={feedbackHref} place={focus ? "header" : "tab"} />
  );
  return (
    <div className="flex flex-1 flex-col">
      {focus && (
        <div className="flex items-center justify-between gap-3 border-b border-zinc-200 px-4 sm:border-0 sm:p-0">
          <Link href={focus.href} className="flex min-h-12 min-w-0 flex-1 items-center gap-1.5 text-sm text-zinc-600 sm:hidden">
            <span aria-hidden>←</span> <span className="truncate">{focus.label}</span>
          </Link>
          {feedback}
        </div>
      )}
      <header className={`items-center justify-between gap-3 border-b border-zinc-200 px-4 py-1.5 sm:py-3 ${focus ? "hidden sm:flex" : "flex"}`}>
        <nav className="flex shrink-0 items-center gap-4">
          {/* "/" sends each person to their own home page. */}
          <Link href="/" className="flex min-h-11 items-center font-semibold sm:min-h-0">
            Study Club
          </Link>
          {profile.role === "admin" && (
            <Link href="/mentor/people" className="hidden text-sm sm:inline text-zinc-600 hover:text-zinc-900">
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
      <main className={`mx-auto w-full flex-1 px-4 sm:py-8 ${focus ? "pt-4" : "py-6"} ${wide ? "max-w-7xl" : "max-w-3xl"}`}>
        {focus && (
          <BackLink href={focus.href} className="max-sm:hidden">
            {focus.label}
          </BackLink>
        )}
        {children}
      </main>
      <footer
        className={`flex-wrap justify-center gap-x-5 border-t border-zinc-200 px-4 pt-2 pb-[calc(5rem+env(safe-area-inset-bottom))] text-sm text-zinc-600 ${focus ? "hidden sm:flex" : "flex"}`}
      >
        <FooterLink href="/help">Help</FooterLink>
        <FooterLink href="/privacy">Privacy and safety</FooterLink>
        <FooterLink href="/refunds">Refunds and contact</FooterLink>
        <FooterLink href="/terms">Terms</FooterLink>
        <FooterLink href={feedbackHref}>{profile.role === "admin" ? "Feedback board" : "Your feedback"}</FooterLink>
        {/* Only students of 16+ who agreed for themselves can pay for themselves. A plain link, not an advert. */}
        {profile.role === "student" && paysForSelf(profile) && currentBillingMode() !== "off" && (
          <FooterLink href="/student/plan">Your plan</FooterLink>
        )}
      </footer>
      {!focus && <TabBar role={profile.role}>{feedback}</TabBar>}
    </div>
  );
}

function FooterLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="inline-flex min-h-11 items-center hover:text-zinc-900">
      {children}
    </Link>
  );
}
