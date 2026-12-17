import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignedInShell } from "@/components/signed-in-shell";
import { ProgressDashboard } from "@/components/progress-dashboard";
import { MyRatings } from "@/components/my-ratings";
import { ReviewLinks } from "@/components/review-links";
import { NextQuizzes } from "@/components/next-quizzes";
import { StudyWeekStrip } from "@/components/study-week";
import { loadStudentAnswers } from "@/lib/progress/service";
import { studyWeek } from "@/lib/progress/week";
import { NOTES_REQUIRED, type Stage } from "@/lib/progress/stages";
import { createAdminClient } from "@/lib/supabase/admin";
import { ownRating } from "@/lib/ratings/service";
import { countQuestions, ensureDeck, loadQueues } from "@/lib/srs/service";

// The student's home: daily review, then every topic with their progress on it.
export default async function StudentHome() {
  const profile = await requireRole(["student"]);
  const supabase = await createClient();
  // What's ready to review in each subject (server code: cards are written by the server).
  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  const queues = await loadQueues(admin, profile.id);

  // RLS: students see every subject and only approved topics.
  const [{ data: subjects }, { data: topics }, { data: progress }, answers] = await Promise.all([
    supabase.from("subjects").select("id, code, name, grouping_label").order("name"),
    supabase
      .from("objectives")
      .select("id, subject_id, title, statement, locked, sort_order, unit, area_of_study")
      .eq("status", "approved")
      .order("sort_order"),
    supabase.from("topic_progress").select("objective_id, stage").eq("student_id", profile.id),
    loadStudentAnswers(admin, profile.id),
  ]);
  const stages = new Map((progress ?? []).map((p) => [p.objective_id, p.stage as Stage]));
  const stageOf = (id: string) => stages.get(id) ?? "locked";
  const week = studyWeek([...answers.quizTimes, ...answers.reviewTimes], new Date());
  // A subject with no topics yet (still being set up) has nothing to rate.
  const readySubjects = (subjects ?? []).filter((s) => (topics ?? []).some((t) => t.subject_id === s.id));

  // RLS: only the subjects this student is enrolled in. Only their own rating leaves the server.
  const ratings = await Promise.all(
    readySubjects.map(async (s) => ({ subjectId: s.id, name: s.name, ...(await ownRating(admin, s.id, profile.id)) })),
  );

  const questionCounts = new Map(
    await Promise.all((subjects ?? []).map(async (s) => [s.id, await countQuestions(admin, s.id)] as const)),
  );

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

      <section className="mt-6">
        <h2 className="mb-2 font-semibold">This week</h2>
        <StudyWeekStrip week={week} />
      </section>

      <section className="mt-8">
        <h2 className="mb-2 font-semibold">Daily review</h2>
        {queues.size > 0 ? (
          <ReviewLinks subjects={subjects ?? []} queues={queues} questionCounts={questionCounts} />
        ) : (
          <p className="text-sm text-zinc-600">Nothing yet. Your first checkpoint quiz adds questions here.</p>
        )}
      </section>

      <NextQuizzes subjects={subjects ?? []} topics={topics ?? []} stageOf={stageOf} />

      {ratings.length > 0 && <MyRatings ratings={ratings} />}

      <h2 className="mt-8 mb-2 font-semibold">My progress</h2>
      <ProgressDashboard
        studentId={profile.id}
        linkTopics
        subjects={subjects ?? []}
        topics={topics ?? []}
        stageOf={stageOf}
        scores={answers.scores}
      />
    </SignedInShell>
  );
}
