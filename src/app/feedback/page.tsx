import Link from "next/link";
import { homeFor, requireRole } from "@/lib/auth";
import { FeedbackList, type FeedbackItem } from "@/components/feedback-list";
import { MyQuestionFlags } from "@/components/my-question-flags";
import { SignedInShell } from "@/components/signed-in-shell";
import { loadMyFlags } from "@/lib/flags/service";
import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

// A person's own suggestions about the app. New ones are sent with the Feedback
// button on any page; the admin works through them on /mentor/feedback.
export default async function FeedbackPage() {
  const profile = await requireRole(["student", "parent", "mentor", "admin"]);
  if (profile.role === "admin") redirect("/mentor/feedback");
  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("app_feedback")
    .select("id, area, body, status, reply, spot, created_at")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const flags = profile.role === "student" ? await loadMyFlags(supabase, profile.id) : [];

  return (
    <SignedInShell profile={profile}>
      <Link href={homeFor(profile.role)} className="text-sm text-zinc-600">
        ← Home
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Your feedback</h1>
      <p className="mt-2 mb-6 text-zinc-600">
        Want to change something in the app? Go to that page, press <strong>Feedback</strong> in the corner and tap the thing
        you mean. The club admin reads every one. Please leave out personal details.
      </p>
      {error ? (
        <p className="text-sm text-red-700">Your feedback couldn&apos;t be loaded. Please try again later.</p>
      ) : items.length > 0 ? (
        <FeedbackList items={items as FeedbackItem[]} />
      ) : (
        <p className="text-zinc-600">Nothing sent yet.</p>
      )}

      {profile.role === "student" && (
        <section className="mt-8">
          <h2 className="mb-3 text-lg font-semibold">Questions you flagged</h2>
          {flags.length > 0 ? (
            <MyQuestionFlags flags={flags} />
          ) : (
            <p className="text-zinc-600">None yet. If a quiz or review question looks wrong, press “Flag this question” under it.</p>
          )}
        </section>
      )}
    </SignedInShell>
  );
}
