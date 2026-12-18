import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { FeedbackNews } from "@/components/feedback-news";
import { ChildSummary } from "@/components/child-summary";
import { ProgressDashboard } from "@/components/progress-dashboard";
import { loadStudentAnswers } from "@/lib/progress/service";
import { weakestTopics } from "@/lib/progress/scores";
import { NOTES_REQUIRED, type Stage } from "@/lib/progress/stages";
import { countByWeek, isThisWeek, subjectWeek } from "@/lib/progress/week";
import { refreshDeckStages } from "@/lib/srs/service";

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

  // Only children this parent is linked to (childIds comes from their own links above).
  const admin = createAdminClient();
  await Promise.all(childIds.map((id) => refreshDeckStages(admin, id, new Date())));
  const [{ data: children }, { data: subjects }, { data: topics }, { data: progress }, { data: enrolments }] = await Promise.all([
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
      ? supabase.from("topic_progress").select("student_id, objective_id, stage, checkpoint_passed_at").in("student_id", childIds)
      : Promise.resolve({ data: [] as { student_id: string; objective_id: string; stage: string; checkpoint_passed_at: string | null }[] }),
    childIds.length
      ? supabase.from("student_subjects").select("student_id, subject_id").in("student_id", childIds)
      : Promise.resolve({ data: [] as { student_id: string; subject_id: string }[] }),
  ]);
  const now = new Date();
  const answersOf = new Map(
    await Promise.all((children ?? []).map(async (c) => [c.id, await loadStudentAnswers(admin, c.id)] as const)),
  );

  return (
    <SignedInShell profile={profile}>
      <h1 className="text-2xl font-semibold">Parent area</h1>
      <p className="mt-2 text-zinc-600">
        Each topic goes: {NOTES_REQUIRED ? "notes in → " : ""}checkpoint passed → practising → secure. You see progress, not
        your child&apos;s notes or answers.
      </p>
      <FeedbackNews userId={profile.id} />
      {(children ?? []).length === 0 && <p className="mt-6 text-zinc-600">No children are linked to your account yet.</p>}
      {(children ?? []).length > 1 && (
        <nav aria-label="Your children" className="mt-4 flex flex-wrap gap-2">
          {(children ?? []).map((child) => (
            <a key={child.id} href={`#${child.id}`} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm font-medium">
              {child.display_name}
            </a>
          ))}
        </nav>
      )}
      {(children ?? []).map((child) => {
        const mySubjects = (subjects ?? []).filter((s) =>
          (enrolments ?? []).some((e) => e.student_id === child.id && e.subject_id === s.id),
        );
        const myProgress = (progress ?? []).filter((p) => p.student_id === child.id);
        const answers = answersOf.get(child.id);
        const scores = answers?.scores ?? new Map();
        const reviews = answers?.reviews ?? [];
        // Not answers.quizzes: parents are told about quizzes passed, not every try (privacy page).
        const passes = myProgress.flatMap((p) =>
          p.checkpoint_passed_at ? [{ topicId: p.objective_id, at: p.checkpoint_passed_at }] : [],
        );
        const weeks = mySubjects.flatMap((s) => {
          const list = (topics ?? []).filter((t) => t.subject_id === s.id);
          return list.length > 0 ? [{ subjectId: s.id, name: s.name, week: subjectWeek([...reviews, ...passes], list, now) }] : [];
        });
        // A topic's name and subject, for topics of subjects the child takes.
        const named = (topicId: string) => {
          const topic = (topics ?? []).find((t) => t.id === topicId);
          const subject = mySubjects.find((s) => s.id === topic?.subject_id);
          return topic && subject ? { title: topic.title ?? topic.statement, subject: subject.name } : null;
        };
        return (
          <section key={child.id} id={child.id} className="mt-8 scroll-mt-4">
            <h2 className="mb-3 text-xl font-semibold">
              {child.display_name}
              {child.year_level ? <span className="font-normal text-zinc-600"> · Year {child.year_level}</span> : null}
            </h2>
            <ChildSummary
              name={child.display_name}
              weeks={weeks}
              reviewed={countByWeek(reviews.map((r) => r.at), now)}
              passed={myProgress.flatMap((p) => {
                const topic = p.checkpoint_passed_at && isThisWeek(p.checkpoint_passed_at, now) ? named(p.objective_id) : null;
                return topic ? [topic] : [];
              })}
              help={weakestTopics(scores, 3).flatMap(({ topicId, score }) => {
                const topic = named(topicId);
                return topic ? [{ ...topic, score }] : [];
              })}
            />
            <h3 className="mt-6 mb-2 font-semibold">Progress in each subject</h3>
            <ProgressDashboard
              studentId={child.id}
              subjects={mySubjects}
              topics={topics ?? []}
              scores={scores}
              stageOf={(topicId) => (myProgress.find((p) => p.objective_id === topicId)?.stage ?? "locked") as Stage}
            />
          </section>
        );
      })}
    </SignedInShell>
  );
}
