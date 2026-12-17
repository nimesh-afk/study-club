import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignedInShell } from "@/components/signed-in-shell";
import { ProgressDashboard } from "@/components/progress-dashboard";
import { loadTopicScores } from "@/lib/progress/service";
import { NOTES_REQUIRED, type Stage } from "@/lib/progress/stages";
import { createAdminClient } from "@/lib/supabase/admin";
import { ensureDeck, loadQueue } from "@/lib/srs/service";

// The student's home: daily review, then every topic with their progress on it.
export default async function StudentHome() {
  const profile = await requireRole(["student"]);
  const supabase = await createClient();
  // The daily review count (server code: cards are written by the server).
  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  const review = await loadQueue(admin, profile.id);

  // RLS: students see every subject and only approved topics.
  const [{ data: subjects }, { data: topics }, { data: progress }, scores] = await Promise.all([
    supabase.from("subjects").select("id, name, grouping_label").order("name"),
    supabase
      .from("objectives")
      .select("id, subject_id, title, statement, locked, sort_order, unit, area_of_study")
      .eq("status", "approved")
      .order("sort_order"),
    supabase.from("topic_progress").select("objective_id, stage").eq("student_id", profile.id),
    loadTopicScores(admin, profile.id),
  ]);
  const stages = new Map((progress ?? []).map((p) => [p.objective_id, p.stage as Stage]));

  return (
    <SignedInShell profile={profile}>
      <h1 className="text-2xl font-semibold">Hi {profile.display_name}</h1>
      <p className="mt-2 text-zinc-600">
        {NOTES_REQUIRED
          ? "Pick a topic. Step 1 is sending photos of your handwritten notes; then a short checkpoint quiz unlocks daily review."
          : "Pick a topic and take its checkpoint quiz. Passing it adds the topic to your daily review."}{" "}
        {NOTES_REQUIRED
          ? "Notes checks and written-answer marking are done by an AI, not a person."
          : "Written quiz answers are marked by an AI, not a person."}
      </p>

      <Link
        href="/student/review"
        className={`mt-6 flex items-center justify-between gap-3 rounded-xl border p-4 ${review.cards.length > 0 ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200"}`}
      >
        <span>
          <span className="block font-semibold">Daily review</span>
          <span className={`block text-sm ${review.cards.length > 0 ? "text-zinc-300" : "text-zinc-600"}`}>
            {review.cards.length > 0
              ? `${review.cards.length} card${review.cards.length === 1 ? "" : "s"} ready`
              : review.doneToday > 0
                ? `All done for today (${review.doneToday} cards)`
                : "Nothing due right now"}
          </span>
        </span>
        <span aria-hidden>→</span>
      </Link>

      <div className="mt-6">
        <ProgressDashboard
          studentId={profile.id}
          linkTopics
          subjects={subjects ?? []}
          topics={topics ?? []}
          stageOf={(id) => stages.get(id) ?? "locked"}
          scores={scores}
        />
      </div>
    </SignedInShell>
  );
}
