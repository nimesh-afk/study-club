import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignedInShell } from "@/components/signed-in-shell";
import { ScoresNote } from "@/components/progress-dashboard";
import { MyRatings } from "@/components/my-ratings";
import { RewardNote } from "@/components/reward-note";
import { FeedbackNews } from "@/components/feedback-news";
import { SubjectCard } from "@/components/subject-card";
import { INVITE_REWARDS, REWARDS, REWARD_DAYS, STUDY_DAYS_NEEDED } from "@/lib/invites/rewards";
import { rewardDaysEnd } from "@/lib/invites/rewards-service";
import { PLAN } from "@/lib/progress/plan";
import { loadStudentAnswers } from "@/lib/progress/service";
import { subjectWeek, weekTotal } from "@/lib/progress/week";
import { NOTES_REQUIRED, reached, type Stage } from "@/lib/progress/stages";
import { createAdminClient } from "@/lib/supabase/admin";
import { ownRating } from "@/lib/ratings/service";
import { countQuestions, ensureDeck, loadQueues } from "@/lib/srs/service";
import { subjectsWithParts } from "@/lib/parts/service";

// The student's home: one card per subject (progress, study days, daily review,
// next quiz, topics), then their ratings.
export default async function StudentHome() {
  const profile = await requireRole(["student"]);
  const supabase = await createClient();
  // What's ready to review in each subject (server code: cards are written by the server).
  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  const queues = await loadQueues(admin, profile.id);

  // RLS: students see every subject and only approved topics.
  const [{ data: subjects }, { data: topics }, { data: progress }, answers, partsSubjects, rewardUntil] = await Promise.all([
    supabase.from("subjects").select("id, code, name, grouping_label").order("name"),
    supabase
      .from("objectives")
      .select("id, subject_id, title, statement, locked, sort_order, unit, area_of_study")
      .eq("status", "approved")
      .order("sort_order"),
    supabase.from("topic_progress").select("objective_id, stage").eq("student_id", profile.id),
    loadStudentAnswers(admin, profile.id),
    subjectsWithParts(admin),
    rewardDaysEnd(admin, profile.id),
  ]);
  const stages = new Map((progress ?? []).map((p) => [p.objective_id, p.stage as Stage]));
  const stageOf = (id: string) => stages.get(id) ?? "locked";
  // A subject with no topics yet (still being set up) has nothing to rate.
  const readySubjects = (subjects ?? []).filter((s) => (topics ?? []).some((t) => t.subject_id === s.id));
  const now = new Date();
  const cards = readySubjects.map((subject) => {
    const list = (topics ?? []).filter((t) => t.subject_id === subject.id);
    return { subject, list, week: subjectWeek([...answers.quizzes, ...answers.reviews], list, now) };
  });
  const total = weekTotal(cards.map((c) => c.week));

  // RLS: only the subjects this student is enrolled in. Only their own rating leaves the server.
  const ratings = await Promise.all(
    readySubjects.map(async (s) => ({ subjectId: s.id, name: s.name, ...(await ownRating(admin, s.id, profile.id)) })),
  );

  const questionCounts = new Map(
    await Promise.all(readySubjects.map(async (s) => [s.id, await countQuestions(admin, profile.id, s.id)] as const)),
  );

  return (
    <SignedInShell profile={profile}>
      <h1 className="text-2xl font-semibold">Hi {profile.display_name}</h1>
      <p className="mt-1 text-sm text-zinc-600 sm:text-base">
        {/* How it works, until they've passed a quiz. */}
        {![...stages.values()].some((stage) => reached(stage, "checkpoint_passed")) &&
          (NOTES_REQUIRED
            ? "Pick a topic. Step 1 is sending photos of your handwritten notes; then a short checkpoint quiz unlocks daily review. "
            : "Pick a topic and take its checkpoint quiz. Passing it adds the topic to your daily review. ")}
        {NOTES_REQUIRED
          ? "Notes checks and written-answer marking are done by an AI, not a person."
          : "Written quiz answers are marked by an AI, not a person."}
      </p>

      <FeedbackNews userId={profile.id} />
      {rewardUntil && <RewardNote until={rewardUntil} />}

      {cards.length > 0 ? (
        <>
          <p className="mt-4 rounded-xl bg-zinc-50 p-3 sm:p-4">
            <strong>
              {total.studied} of {total.goal} study days this week
            </strong>
            <span className="mt-1 block text-sm text-zinc-600">
              Aim for {PLAN.studyDaysPerWeek} days in each subject. A day counts when you do a quiz or daily review in it.
            </span>
          </p>
          <div className="mt-4 mb-4 flex flex-col gap-4">
            {cards.map(({ subject, list, week }) => (
              <SubjectCard
                key={subject.id}
                studentId={profile.id}
                subject={subject}
                topics={list}
                stageOf={stageOf}
                scores={answers.scores}
                week={week}
                queue={queues.get(subject.id)}
                questions={questionCounts.get(subject.id) ?? 0}
                partsMap={partsSubjects.has(subject.id)}
              />
            ))}
          </div>
          <ScoresNote />
        </>
      ) : (
        <p className="mt-6 text-zinc-600">No topics are ready yet.</p>
      )}

      {ratings.length > 0 && <MyRatings ratings={ratings} />}
      <p className="mt-8">
        <Link href="/student/invite" className="flex min-h-12 items-center justify-center rounded-lg border border-zinc-300 px-4 font-medium sm:inline-flex">
          Invite a friend
        </Link>
        {INVITE_REWARDS && (profile.tier === "free" || rewardUntil) && (
          <span className="mt-2 block text-sm text-zinc-600">
            They get {REWARD_DAYS} days of every subject and the AI checks. You get {REWARDS.study.days} free days if they study on {STUDY_DAYS_NEEDED}{" "}
            of them, and {REWARDS.paid.days} more if they go on to pay for Premium.
          </span>
        )}
      </p>
    </SignedInShell>
  );
}
