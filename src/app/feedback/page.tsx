import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile, homeFor } from "@/lib/auth";
import { FeedbackList, type FeedbackItem } from "@/components/feedback-list";
import { SignedInShell } from "@/components/signed-in-shell";
import { areaFromPath, areasFor } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";
import { FeedbackForm } from "./feedback-form";

// Suggestions about the app itself. The club admin answers them on /mentor/feedback.
export default async function FeedbackPage({ searchParams }: PageProps<"/feedback">) {
  const { userId, profile } = await getCurrentProfile();
  if (!userId) redirect("/login");
  if (!profile) redirect("/account-not-ready");
  if (profile.role === "admin") redirect("/mentor/feedback");

  const { from } = await searchParams;
  const supabase = await createClient();
  const { data: items, error } = await supabase
    .from("app_feedback")
    .select("id, area, body, status, reply, created_at")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false })
    .limit(100);

  return (
    <SignedInShell profile={profile}>
      <Link href={homeFor(profile.role)} className="text-sm text-zinc-600">
        ← Home
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Help make the app better</h1>
      <p className="mt-2 mb-6 text-zinc-600">
        Suggest anything about the app: a new feature, a page that&apos;s confusing, or steps that should work
        differently. The club admin reads every one and answers here. Please leave out personal details.
      </p>
      <FeedbackForm areas={areasFor(profile.role)} startArea={areaFromPath(profile.role, typeof from === "string" ? from : "")} />
      {profile.role === "student" && (
        <p className="mt-4 text-sm text-zinc-600">
          Messages here aren&apos;t read straight away. If you&apos;re upset or don&apos;t feel safe, tell an adult you trust or call
          Kids Helpline on <strong>1800 55 1800</strong> (free, any time). In an emergency, call <strong>000</strong>.
        </p>
      )}

      <h2 className="mt-8 mb-3 text-lg font-semibold">Your suggestions</h2>
      {error ? (
        <p className="text-sm text-red-700">Your suggestions couldn&apos;t be loaded. Please try again later.</p>
      ) : items.length > 0 ? (
        <FeedbackList items={items as FeedbackItem[]} />
      ) : (
        <p className="text-zinc-600">None yet.</p>
      )}
    </SignedInShell>
  );
}
