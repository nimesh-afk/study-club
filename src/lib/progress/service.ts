// Server-only: question scores and answer times for the progress dashboard. Parents
// can't read quiz attempts (they hold the student's answers), so this reads them with
// the admin client and returns COUNTS and TIMES only. The caller must have checked that the
// person may see this student (own profile, or a row in student_links).
import { createAdminClient } from "@/lib/supabase/admin";
import type { AttemptResult } from "@/lib/checkpoint/service";
import { topicScores, type AnswerRecord, type Score } from "./scores";

const PAGE = 1000; // Supabase returns at most 1,000 rows at a time.
const GOOD = 3; // Written answers rate themselves: Good or Easy counts as right.

export type StudentAnswers = {
  scores: Map<string, Score>; // by topic
  // For study days: when each quiz was marked or review question answered, and on which topic.
  studied: { topicId: string; at: string }[];
  reviewTimes: string[];
};

export async function loadStudentAnswers(
  admin: ReturnType<typeof createAdminClient>,
  studentId: string,
): Promise<StudentAnswers> {
  const answers: AnswerRecord[] = [];
  const studied: StudentAnswers["studied"] = [];
  const reviewTimes: string[] = [];

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from("checkpoint_attempts")
      .select("objective_id, results, marked_at")
      .eq("student_id", studentId)
      .eq("status", "marked")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error("Could not load quiz scores.");
    for (const attempt of data) {
      studied.push({ topicId: attempt.objective_id, at: attempt.marked_at });
      for (const r of (attempt.results ?? []) as AttemptResult[])
        if (!r.unmarked)
          answers.push({ questionId: r.question_id, topicId: attempt.objective_id, right: r.correct, at: attempt.marked_at });
    }
    if (data.length < PAGE) break;
  }

  for (let from = 0; ; from += PAGE) {
    const { data, error } = await admin
      .from("review_logs")
      .select("rating, correct, reviewed_at, cards(question_id, objective_id)")
      .eq("student_id", studentId)
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) throw new Error("Could not load review scores.");
    for (const log of data) {
      reviewTimes.push(log.reviewed_at);
      const card = log.cards as unknown as { question_id: string; objective_id: string } | null;
      if (card) {
        studied.push({ topicId: card.objective_id, at: log.reviewed_at });
        answers.push({
          questionId: card.question_id,
          topicId: card.objective_id,
          right: log.correct ?? log.rating >= GOOD,
          at: log.reviewed_at,
        });
      }
    }
    if (data.length < PAGE) break;
  }
  return { scores: topicScores(answers), studied, reviewTimes };
}
