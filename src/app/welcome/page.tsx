import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import { CONTACT_EMAIL } from "@/lib/billing/rules";
import { stillHasToAgree } from "@/lib/consent";
import { AgreeForm } from "./agree-form";

export const metadata: Metadata = { title: "Welcome · Study Club" };

// First log-in for a student who agrees for themself. The app stays closed until they do.
export default async function WelcomePage() {
  const { userId, profile } = await getCurrentProfile();
  if (!userId) redirect("/login");
  if (!profile) redirect("/account-not-ready");
  if (!stillHasToAgree(profile)) redirect(homeFor(profile.role));

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-6 px-5 py-10">
      <div>
        <h1 className="text-2xl font-semibold">Hi {profile.display_name}. Before you start</h1>
        <p className="mt-2 text-zinc-600">This is your decision, so here&apos;s what you&apos;re agreeing to.</p>
      </div>
      <ul className="flex list-disc flex-col gap-3 pl-5">
        <li>
          <strong>What we keep:</strong> your email, the name you go by, your year level and subjects, your quiz answers and scores, and
          your review history.
        </li>
        <li>
          <strong>Who sees it:</strong> you, any mentor linked to you, and the person who runs the club. If a parent is linked, they see
          your progress, not your answers.
        </li>
        <li>
          <strong>AI marks some answers.</strong> It&apos;s Claude, made by Anthropic, not a person, and it can be wrong. Your answers may
          be processed outside Australia, without your name.
        </li>
        <li>
          <strong>If you write that you or someone else isn&apos;t safe,</strong> a mentor or the person who runs the club can see it, so
          they can check in. Nobody watches it around the clock. For help now, call Kids Helpline on 1800 55 1800, or 000 in an emergency.
        </li>
        <li>
          <strong>You can change your mind.</strong> Email{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="break-words underline">
            {CONTACT_EMAIL}
          </a>{" "}
          and we&apos;ll delete your account and everything in it.
        </li>
      </ul>
      <p>
        <Link href="/privacy" className="underline">
          Read the full privacy page
        </Link>
        {" and the "}
        <Link href="/terms" className="underline">
          terms of use
        </Link>
        , which you&apos;re also agreeing to.
      </p>
      <AgreeForm />
      <form action={signOut} className="text-zinc-600">
        Under 16, or not sure?{" "}
        <button type="submit" className="min-h-11 underline">
          Log out
        </button>{" "}
        and talk to a parent or carer, then the person who added you.
      </form>
    </main>
  );
}
