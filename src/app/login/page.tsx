import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { googleLogin } from "./actions";
import { LoginForm } from "./login-form";

const PROBLEMS: Record<string, string> = {
  invalid: "That sign-in link has expired or was opened in a different browser. Please ask for a code below.",
  "not-member":
    "That Google account isn't a Study Club member. Choose the one with the email you were invited with, or ask for a code below.",
  "google-failed": "Google sign-in didn't work this time. Please try again, or ask for a code below.",
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ link?: string }>;
}) {
  const { link } = await searchParams;
  const problem = link && Object.hasOwn(PROBLEMS, link) ? PROBLEMS[link] : null;
  // Already logged in? Go straight to your own area.
  const { profile } = await getCurrentProfile();
  if (profile) redirect(homeFor(profile.role));

  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <div>
        <h1 className="text-2xl font-semibold">Study Club</h1>
        <p className="mt-1 text-zinc-600">Log in with the email you were invited with.</p>
      </div>
      {problem && (
        <p role="alert" className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-800">
          {problem}
        </p>
      )}
      <form action={googleLogin}>
        <button className="w-full rounded-lg border border-zinc-300 px-4 py-3 text-base font-medium hover:bg-zinc-50">
          Continue with Google
        </button>
      </form>
      <p className="flex items-center gap-3 text-sm text-zinc-600 before:h-px before:flex-1 before:bg-zinc-200 after:h-px after:flex-1 after:bg-zinc-200">
        or
      </p>
      <LoginForm />
      <p className="text-sm text-zinc-600">
        Some checking in Study Club is done by an AI, not a person.{" "}
        <Link href="/privacy" className="underline">
          Privacy and safety
        </Link>
      </p>
    </main>
  );
}
