import Link from "next/link";
import { homeFor, requireRole } from "@/lib/auth";
import { FeedbackList, type FeedbackItem } from "@/components/feedback-list";
import { SignedInShell } from "@/components/signed-in-shell";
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
    </SignedInShell>
  );
}
