// Server-only: loads a subject's questions and everyone's answers, and rates
// them. It reads every student's results with the admin client, so the caller
// must check who is asking and show only what they may see:
//   * mentors and admins: question ratings, and students they can already see;
//   * a student: their own rating and improvement only (ownRating).
// Never send the whole result to a student's or parent's page.
import { createAdminClient } from "@/lib/supabase/admin";
import { allRows } from "@/lib/supabase/all-rows";
import type { AttemptResult } from "@/lib/checkpoint/service";
import { improvements, type Improvement } from "./improvement";
import { rate, type RatedAnswer, type RatedQuestion, type StudentRating } from "./ratings";

type Admin = ReturnType<typeof createAdminClient>;

type QuestionRow = {
  id: string;
  objective_id: string | null;
  status: string;
  kind: RatedQuestion["kind"];
  marks: number | null;
  source_ref: string | null;
  state_pct: number | null;
  context: string | null;
  stem: string;
  options: { text: string }[] | null;
  answer: { marking_points?: string[] } | null;
};

const QUESTION_COLUMNS = "id, objective_id, status, kind, marks, source_ref, state_pct, context, stem, options, answer";

// Every question in the subject, or only the ones in `ids`.
async function loadQuestions(admin: Admin, subjectId: string, ids: string[] | null): Promise<QuestionRow[]> {
  const load = (some: string[] | null) =>
    allRows<QuestionRow>((from, to) => {
      const query = admin.from("questions").select(QUESTION_COLUMNS).eq("subject_id", subjectId);
      return (some ? query.in("id", some) : query).order("id").range(from, to);
    });
  if (!ids) return load(null);
  // In groups, because the list of ids goes in the request's address.
  const groups: string[][] = [];
  for (let i = 0; i < ids.length; i += 100) groups.push(ids.slice(i, i + 100));
  return (await Promise.all(groups.map(load))).flat();
}

// `answeredOnly`: leave out questions nobody has tried. They can't change a student's
// rating, and loading them makes the student's home page slow.
export async function subjectRatings(admin: Admin, subjectId: string, answeredOnly = false) {
  const [attempts, logs] = await Promise.all([
    allRows<{ student_id: string; results: AttemptResult[] | null; marked_at: string }>((from, to) =>
      admin
        .from("checkpoint_attempts")
        .select("id, student_id, results, marked_at, objectives!inner(subject_id)")
        .eq("objectives.subject_id", subjectId)
        .eq("status", "marked")
        .order("id")
        .range(from, to),
    ),
    allRows<{ student_id: string; correct: boolean | null; answer_ms: number | null; reviewed_at: string; cards: { question_id: string } }>((from, to) =>
      admin
        .from("review_logs")
        .select("id, student_id, correct, answer_ms, reviewed_at, cards!inner(question_id, objectives!inner(subject_id))")
        .eq("cards.objectives.subject_id", subjectId)
        .order("id")
        .range(from, to),
    ),
  ]);

  const answers: RatedAnswer[] = [
    ...attempts.flatMap((a) =>
      (a.results ?? []).map((r) => ({
        studentId: a.student_id,
        questionId: r.question_id,
        right: r.unmarked ? null : r.correct,
        at: a.marked_at,
        ms: r.ms ?? null,
      })),
    ),
    // `correct` is null when the student marked their own written answer.
    ...logs.map((l) => ({ studentId: l.student_id, questionId: l.cards.question_id, right: l.correct, at: l.reviewed_at, ms: l.answer_ms })),
  ];
  const ids = answeredOnly ? [...new Set(answers.map((a) => a.questionId))] : null;
  const questions = await loadQuestions(admin, subjectId, ids);
  const rated = rate(
    questions.map((q) => ({
      id: q.id,
      kind: q.kind,
      marks: q.marks,
      markingPoints: q.answer?.marking_points?.length ?? 0,
      length: (q.context?.length ?? 0) + q.stem.length,
      numberOptions: (q.options ?? []).filter((o) => /^[^A-Za-z]*\d/.test(o.text)).length >= 3,
      fromExam: q.source_ref?.startsWith("VCAA") ?? false,
      statePct: q.state_pct,
    })),
    answers,
  );
  const improvement = improvements(answers, new Set(questions.filter((q) => q.kind === "mcq").map((q) => q.id)));
  return { ...rated, improvement, list: questions.map((q) => ({ id: q.id, topicId: q.objective_id, status: q.status })) };
}

// One student's own rating and improvement in a subject (null before there are any usable answers).
export async function ownRating(
  admin: Admin,
  subjectId: string,
  studentId: string,
): Promise<{ rating: StudentRating | null; improvement: Improvement | null }> {
  const { students, improvement } = await subjectRatings(admin, subjectId, true);
  return { rating: students.get(studentId) ?? null, improvement: improvement.get(studentId) ?? null };
}
