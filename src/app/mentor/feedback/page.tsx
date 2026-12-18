import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { FeedbackBoard } from "@/components/feedback-board";
import type { FeedbackItem } from "@/components/feedback-list";
import { SignedInShell } from "@/components/signed-in-shell";
import { showDate } from "@/lib/dates";
import { topicIdIn } from "@/lib/feedback";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";

type Row = FeedbackItem & { user_id: string; page: string | null; device: string | null };

// Everyone's suggestions about the app, as a board for the admin.
export default async function FeedbackBoardPage() {
  const profile = await requireRole(["admin"]);
  const supabase = await createClient(); // RLS: admins read every suggestion, profile and topic.
  const [rows, { data: people }] = await Promise.all([
    allRows<Row>((from, to) =>
      supabase
        .from("app_feedback")
        .select("id, user_id, area, body, status, reply, page, spot, device, created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
    supabase.from("profiles").select("id, display_name, role"),
  ]);
  const topicIds = [...new Set(rows.flatMap((r) => topicIdIn(r.page) ?? []))];
  const { data: topics } = topicIds.length
    ? await supabase.from("objectives").select("id, title, statement").in("id", topicIds)
    : { data: [] };
  const personOf = new Map((people ?? []).map((p) => [p.id, `${p.display_name} (${p.role})`]));
  const topicOf = new Map((topics ?? []).map((t) => [t.id as string, (t.title ?? t.statement) as string]));

  const items = rows.map((r) => ({
    ...r,
    sender: personOf.get(r.user_id) ?? "Someone",
    date: showDate(r.created_at),
    topic: topicOf.get(topicIdIn(r.page) ?? "") ?? null,
  }));
  return (
    <SignedInShell profile={profile} wide>
      <Link href="/mentor" className="text-sm text-zinc-600 hover:text-zinc-900">
        ← Back to mentor area
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Feedback</h1>
      <p className="mt-2 mb-6 text-zinc-600">
        The sender sees which column their note is in, and your reply. You can pin notes yourself with the Feedback button.
      </p>
      {/* key: start again from the saved cards when a new one arrives. */}
      <FeedbackBoard key={rows[0]?.id ?? "empty"} items={items} />
    </SignedInShell>
  );
}
