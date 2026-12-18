import Link from "next/link";
import type { ReactNode } from "react";
import type { Profile } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { FeedbackLink } from "@/components/feedback-link";

const roleLabel: Record<Profile["role"], string> = {
  student: "Student",
  mentor: "Mentor",
  parent: "Parent",
  admin: "Admin",
};

// Header + page frame for everyone who is logged in.
export function SignedInShell({
  profile,
  children,
}: {
  profile: Profile;
  children: ReactNode;
}) {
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
          {/* Admins answer suggestions instead: the button is in the mentor area. */}
          {profile.role !== "admin" && <FeedbackLink />}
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
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-zinc-200 px-4 py-4 text-center text-sm text-zinc-600">
        <Link href="/privacy" className="hover:text-zinc-900">
          Privacy and safety
        </Link>
      </footer>
    </div>
  );
}
