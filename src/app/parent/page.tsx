import { requireRole } from "@/lib/auth";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { ProgressDashboard } from "@/components/progress-dashboard";
import { loadStudentAnswers } from "@/lib/progress/service";
import { NOTES_REQUIRED, type Stage } from "@/lib/progress/stages";
import { refreshDeckStages } from "@/lib/srs/service";
import { activitySince, activityText, reviewActivity } from "@/lib/srs/activity";

// Parents see a progress summary for each linked child (CLAUDE.md 6.2):
// topic stages and question scores (counts), not notes photos or answers.
export default async function ParentHome() {
  const profile = await requireRole(["parent"]);
  const supabase = await createClient();

  // RLS: a parent sees their own links, their linked children's profiles and progress.
  const { data: links } = await supabase
    .from("student_links")
    .select("student_id")
    .eq("linked_user_id", profile.id)
    .eq("relationship", "parent");
  const childIds = (links ?? []).map((l) => l.student_id);

  const weekAgo = activitySince();
  // Only children this parent is linked to (childIds comes from their own links above).
  const admin = createAdminClient();
  await Promise.all(childIds.map((id) => refreshDeckStages(admin, id, new Date())));
  const [{ data: children }, { data: subjects }, { data: topics }, { data: progress }, logs, { data: enrolments }] = await Promise.all([
    childIds.length
      ? supabase.from("profiles").select("id, display_name, year_level").in("id", childIds).order("display_name")
      : Promise.resolve({ data: [] as { id: string; display_name: string; year_level: number | null }[] }),
    supabase.from("subjects").select("id, name, grouping_label").order("name"),
    supabase
      .from("objectives")
      .select("id, subject_id, title, statement, unit, area_of_study, locked, sort_order")
      .eq("status", "approved")
      .order("sort_order"),
    childIds.length
      ? supabase.from("topic_progress").select("student_id, objective_id, stage").in("student_id", childIds)
      : Promise.resolve({ data: [] as { student_id: string; objective_id: string; stage: string }[] }),
    // Review activity only (which cards, when), never answers.
    childIds.length
      ? allRows<{ student_id: string; card_id: string; reviewed_at: string }>((from, to) =>
          supabase
            .from("review_logs")
            .select("student_id, card_id, reviewed_at")
            .in("student_id", childIds)
            .gte("reviewed_at", weekAgo)
            .order("id")
            .range(from, to),
        )
      : Promise.resolve([]),
    childIds.length
      ? supabase.from("student_subjects").select("student_id, subject_id").in("student_id", childIds)
      : Promise.resolve({ data: [] as { student_id: string; subject_id: string }[] }),
  ]);
  const now = new Date();
  const scoresOf = new Map(
    await Promise.all((children ?? []).map(async (c) => [c.id, (await loadStudentAnswers(admin, c.id)).scores] as const)),
  );

  return (
    <SignedInShell profile={profile}>
      <h1 className="text-2xl font-semibold">Parent area</h1>
      <p className="mt-2 text-zinc-600">
        Each topic goes: {NOTES_REQUIRED ? "notes in → " : ""}checkpoint passed → practising → secure. You see progress, not
        your child&apos;s notes or answers.
      </p>
      {(children ?? []).length === 0 && <p className="mt-6 text-zinc-600">No children are linked to your account yet.</p>}
      {(children ?? []).map((child) => (
        <section key={child.id} className="mt-8">
          <h2 className="text-xl font-semibold">
            {child.display_name}
            {child.year_level ? <span className="font-normal text-zinc-600"> · Year {child.year_level}</span> : null}
          </h2>
          <p className="text-sm text-zinc-600">
            {activityText(reviewActivity(logs.filter((l) => l.student_id === child.id), now))}
          </p>
          <div className="mt-5">
            <ProgressDashboard
              studentId={child.id}
              subjects={(subjects ?? []).filter((s) =>
                  (enrolments ?? []).some((e) => e.student_id === child.id && e.subject_id === s.id),
                )}
              topics={topics ?? []}
              scores={scoresOf.get(child.id) ?? new Map()}
              stageOf={(topicId) =>
                ((progress ?? []).find((p) => p.student_id === child.id && p.objective_id === topicId)?.stage ??
                  "locked") as Stage
              }
            />
          </div>
        </section>
      ))}
    </SignedInShell>
  );
}
