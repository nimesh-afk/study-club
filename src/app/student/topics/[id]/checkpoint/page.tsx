import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { questionsForStudent, type AttemptResult, type StudentQuestion } from "@/lib/checkpoint/service";
import { CHECKPOINT_MAX, CHECKPOINT_MIN } from "@/lib/checkpoint/rules";
import { reached } from "@/lib/progress/stages";
import { checkpointAccess } from "@/lib/progress/access";
import { startCheckpoint } from "./actions";
import { ActionBar, barPlain, barPrimary } from "@/components/action-bar";
import { QuizForm } from "./quiz-form";
import { FlagQuestion } from "@/components/flag-question";
import { ExamLabel } from "@/components/exam-label";
import { QuestionFigure } from "@/components/question-figure";
import { Science } from "@/components/science";

// Marking short answers with the AI can take a little while.
export const maxDuration = 60;

export default async function CheckpointPage(props: PageProps<"/student/topics/[id]/checkpoint">) {
  const profile = await requireRole(["student"]);
  const { id } = await props.params;
  const { attempt: attemptParam, notready, care } = await props.searchParams;
  const supabase = await createClient();

  // Student session (RLS): approved topic, own progress, own attempts.
  const { data: topic } = await supabase
    .from("objectives")
    .select("id, title, statement, subjects(code)")
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();
  if (!topic) notFound();
  const access = await checkpointAccess(profile.id, id);
  if (!access?.allowed) redirect(`/student/topics/${id}`);
  const stage = access.stage;

  const { data: attempts } = await supabase
    .from("checkpoint_attempts")
    .select("id, status, question_ids, results, score, total, passed, created_at")
    .eq("student_id", profile.id)
    .eq("objective_id", id)
    .order("created_at", { ascending: false })
    .limit(10);
  const shown =
    (attempts ?? []).find((a) => a.id === attemptParam) ??
    (attempts ?? []).find((a) => a.status === "open") ??
    (reached(stage, "checkpoint_passed") ? (attempts ?? []).find((a) => a.passed) : undefined);
  const title = topic.title ?? topic.statement;
  const subjectCode = (topic.subjects as unknown as { code: string } | null)?.code ?? "";

  // The questions of the attempt being shown (answers are NOT included).
  const admin = createAdminClient();
  const questions = shown ? await questionsForStudent(admin, shown.question_ids as string[]) : [];
  const questionById = new Map(questions.map((q) => [q.id, q]));

  return (
    <SignedInShell profile={profile} focus={{ href: `/student/topics/${id}`, label: title }}>
      <h1 className="text-2xl font-semibold">Checkpoint quiz</h1>
      {/* Short while a quiz is open, so the question is near the top of a phone screen. */}
      {shown?.status === "open" ? (
        <p className="mt-1 text-sm text-zinc-600">
          Get them all right to pass. Written answers are marked by an AI, not a person.
        </p>
      ) : (
        <p className="mt-1 text-zinc-600">
          {CHECKPOINT_MIN}–{CHECKPOINT_MAX} questions on this topic. Get them all right to pass. Every
          try gives you new questions where possible, and you can try again straight away. Written
          answers are marked by an AI, not a person.
        </p>
      )}

      {care && (
        <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
          <p className="font-medium">Is everything OK?</p>
          <p className="mt-1">
            If something is worrying you, please talk to a parent, a mentor or another adult you
            trust. You can also call Kids Helpline on 1800 55 1800 (free, any time) or Lifeline on
            13 11 14. In an emergency, call 000.
          </p>
        </section>
      )}

      {notready && !shown && (
        <p className="mt-6 rounded-lg bg-zinc-50 p-4 text-sm">
          This topic doesn&apos;t have enough approved questions for a checkpoint yet. A mentor is
          adding more: check back soon.
        </p>
      )}

      {shown?.status === "open" && (
        <section className="mt-3 sm:mt-6">
          <QuizForm attemptId={shown.id} objectiveId={id} subjectCode={subjectCode} questions={questions} />
        </section>
      )}

      {shown?.status === "marked" && (
        <section className="mt-6">
          <div
            className={`rounded-xl p-4 ${shown.passed ? "border border-green-200 bg-green-50" : "border border-amber-200 bg-amber-50"}`}
          >
            <p className="text-lg font-semibold">
              {shown.score} / {shown.total} {shown.passed ? "· Passed!" : ""}
            </p>
            <p className="mt-1 text-sm">
              {shown.passed
                ? "Well done. This topic's questions now go into your daily review."
                : "Not yet. Read the answers below, then try a fresh set of questions. The ones you missed are now in your daily review."}
            </p>
          </div>
          <ol className="mt-4 flex flex-col gap-3">
            {((shown.results ?? []) as AttemptResult[]).map((r, i) => {
              const q = questionById.get(r.question_id);
              return (
                <li key={r.question_id} className="rounded-xl border border-zinc-200 p-4">
                  <FlagQuestion questionId={r.question_id} place="results" answerShown />
                  <p className="text-sm text-zinc-600">
                    Question {i + 1} ·{" "}
                    {r.unmarked ? (
                      <span>Not marked</span>
                    ) : (
                      <span className={r.correct ? "text-green-700" : "text-red-700"}>{r.correct ? "Correct" : "Not quite"}</span>
                    )}
                  </p>
                  {q && <div className="mt-1"><ExamLabel label={q.examLabel} /></div>}
                  {q?.context && (
                    <p className="mt-1 whitespace-pre-line text-zinc-700">
                      <Science text={q.context} />
                    </p>
                  )}
                  {q && <QuestionFigure url={q.figureUrl} />}
                  {q && <p className="mt-1 whitespace-pre-line font-medium"><Science text={q.stem} /></p>}
                  <p className="mt-2 text-sm">
                    <span className="text-zinc-600">Your answer:</span> <OptionText question={q} answer={r.response} typed />
                  </p>
                  {!r.correct && (
                    <p className="mt-1 text-sm">
                      <span className="text-zinc-600">Answer:</span> <OptionText question={q} answer={r.correct_answer} />
                    </p>
                  )}
                  {r.feedback && <p className="mt-1 text-sm text-zinc-700"><Science text={r.feedback} /></p>}
                </li>
              );
            })}
          </ol>
        </section>
      )}

      {shown?.status !== "open" && !(shown?.passed) && (
        <ActionBar className="mt-6">
          <form action={startCheckpoint} className="flex">
            <input type="hidden" name="objective_id" value={id} />
            <button className={barPrimary}>{shown ? "Try a fresh set" : "Start the checkpoint"}</button>
          </form>
        </ActionBar>
      )}

      {shown?.passed && (
        <ActionBar className="mt-6">
          <div className="flex gap-3">
            <Link href="/student" className={barPlain}>
              My topics
            </Link>
            <Link href={`/student/review?subject=${subjectCode}`} className={barPrimary}>
              Daily review
            </Link>
          </div>
        </ActionBar>
      )}
    </SignedInShell>
  );
}

// Multiple choice is stored as a letter: show what that option says too.
// Anything the student typed is shown exactly as they wrote it.
function OptionText({ question, answer, typed = false }: { question?: StudentQuestion; answer: string; typed?: boolean }) {
  const option = question?.kind === "mcq" && question.options?.find((o) => o.label.toLowerCase() === answer.trim().toLowerCase());
  if (option)
    return (
      <>
        {option.label}. <Science text={option.text} />
      </>
    );
  return typed ? answer || "(blank)" : <Science text={answer} />;
}
