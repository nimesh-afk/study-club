import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { FeedbackInbox, type InboxItem } from "@/components/feedback-inbox";
import { SignedInShell } from "@/components/signed-in-shell";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";

// Everyone's suggestions about the app, for the admin to answer.
export default async function FeedbackInboxPage() {
  const profile = await requireRole(["admin"]);
  const supabase = await createClient(); // RLS: admins read every suggestion and profile.
  const [items, { data: people }] = await Promise.all([
    allRows<InboxItem>((from, to) =>
      supabase
        .from("app_feedback")
        .select("id, user_id, area, body, status, reply, created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    supabase.from("profiles").select("id, display_name, role"),
  ]);

  return (
    <SignedInShell profile={profile}>
      <Link href="/mentor" className="text-sm text-zinc-600 hover:text-zinc-900">
        ← Back to mentor area
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Feedback</h1>
      <p className="mt-2 mb-6 text-zinc-600">
        Suggestions about the app. The person who sent one sees your status and reply on their Feedback page.
      </p>
      <FeedbackInbox items={items} people={people ?? []} />
    </SignedInShell>
  );
}
