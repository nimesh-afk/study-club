// Server-only: loads a subject's questions and everyone's answers, and rates
// them. It reads every student's results with the admin client, so the caller
// must check who is asking and show only what they may see:
//   * mentors and admins: question ratings, and students they can already see;
//   * a student: their own rating and improvement only (ownRating).
// Never send the whole result to a student's or parent's page.
import { createAdminClient } from "@/lib/supabase/admin";
import type { AttemptResult } from "@/lib/checkpoint/service";
import { improvements, type Improvement } from "./improvement";
import { rate, type RatedAnswer, type RatedQuestion, type StudentRating } from "./ratings";

type Admin = ReturnType<typeof createAdminClient>;
const PAGE = 1000; // Supabase returns at most 1,000 rows at a time.

async function allRows<T>(load: (from: number, to: number) => PromiseLike<{ data: unknown; error: unknown }>): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await load(from, from + PAGE - 1);
    if (error) throw new Error("Could not load the ratings.");
    const page = (data ?? []) as T[];
    rows.push(...page);
    if (page.length < PAGE) return rows;
  }
}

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

export async function subjectRatings(admin: Admin, subjectId: string) {
  const [questions, attempts, logs] = await Promise.all([
    allRows<QuestionRow>((from, to) =>
      admin
        .from("questions")
        .select("id, objective_id, status, kind, marks, source_ref, state_pct, context, stem, options, answer")
        .eq("subject_id", subjectId)
        .order("id")
        .range(from, to),
    ),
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
  const { students, improvement } = await subjectRatings(admin, subjectId);
  return { rating: students.get(studentId) ?? null, improvement: improvement.get(studentId) ?? null };
}
