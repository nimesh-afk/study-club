import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignedInShell } from "@/components/signed-in-shell";
import { NOTES_REQUIRED, STAGE_LABEL, canStartTopic, type Stage } from "@/lib/progress/stages";
import { STAGE_STYLE } from "@/components/student-progress";
import { createAdminClient } from "@/lib/supabase/admin";
import { groupByArea } from "@/lib/areas";
import { ensureDeck, loadQueue } from "@/lib/srs/service";

type Topic = {
  id: string;
  subject_id: string;
  code: string;
  title: string | null;
  statement: string;
  locked: boolean;
  sort_order: number;
  unit: string | null;
  area_of_study: string;
};

export default async function StudentHome() {
  const profile = await requireRole(["student"]);
  const supabase = await createClient();
  // The daily review count (server code: cards are written by the server).
  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  const review = await loadQueue(admin, profile.id);

  // RLS: students see every subject and only approved topics.
  const [{ data: subjects }, { data: topics }, { data: progress }] = await Promise.all([
    supabase.from("subjects").select("id, name, grouping_label").order("name"),
    supabase
      .from("objectives")
      .select("id, subject_id, code, title, statement, locked, sort_order, unit, area_of_study")
      .eq("status", "approved")
      .order("sort_order"),
    supabase.from("topic_progress").select("objective_id, stage").eq("student_id", profile.id),
  ]);
  const stageOf = (id: string) =>
    ((progress ?? []).find((p) => p.objective_id === id)?.stage ?? "locked") as Stage;
  const allTopics = (topics ?? []) as Topic[];
  const withTopics = (subjects ?? []).filter((s) => allTopics.some((t) => t.subject_id === s.id));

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
      <Link
        href="/student/progress"
        className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-4 hover:bg-zinc-50"
      >
        <span>
          <span className="block font-semibold">My progress</span>
          <span className="block text-sm text-zinc-600">How much you&apos;ve finished, and how you&apos;re going on each topic</span>
        </span>
        <span aria-hidden>→</span>
      </Link>

      {withTopics.length === 0 && <p className="mt-6 text-zinc-600">No topics are ready yet. Check back soon.</p>}

      {withTopics.map((subject) => {
        const subjectTopics = allTopics.filter((t) => t.subject_id === subject.id);
        return (
          <section key={subject.id} className="mt-8">
            <h2 className="text-lg font-semibold">{subject.name}</h2>
            {groupByArea(subjectTopics, subject.grouping_label).map((group) => (
              <div key={group.topics[0].id} className="mt-4">
                <h3 className="mb-2 text-sm font-medium text-zinc-700">{group.label}</h3>
                <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200">
                  {group.topics.map((t) => {
                    const stage = stageOf(t.id);
                    const open = canStartTopic(t, subjectTopics, stageOf);
                    return (
                      <li key={t.id}>
                        <Link href={`/student/topics/${t.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-50">
                          <span className={open || stage !== "locked" ? "" : "text-zinc-400"}>{t.title ?? t.statement}</span>
                          <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${STAGE_STYLE[stage]}`}>
                            {stage === "locked" && !open ? "Later" : STAGE_LABEL[stage]}
                          </span>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        );
      })}
    </SignedInShell>
  );
}
