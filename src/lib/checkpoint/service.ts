// Server-only checkpoint jobs (CLAUDE.md 1 step 2). Questions and answers are
// mentor-only in the database, so these use the admin client, always for one
// student who has already been checked (requireRole + topic stage).
// Answers are never sent to the browser before the student has answered.
import { createAdminClient } from "@/lib/supabase/admin";
import { askClaudeJson, AiAnswerError } from "@/lib/ai/client";
import { AiPausedError } from "@/lib/ai/budget";
import {
  MARKED_ANSWERS_SCHEMA,
  MARK_ANSWERS_INSTRUCTIONS,
  buildMarkAnswersPrompt,
  type MarkedAnswer,
} from "@/lib/ai/prompts/mark-answers";
import { markWritten } from "./mark-written";
import { CHECKPOINT_KINDS, mcqCorrect, mcqFeedback, numericCorrect, pickCheckpoint } from "./rules";
import { reached, type Stage } from "@/lib/progress/stages";
import { examLabel } from "@/lib/exam-label";
import { questionFilters, questionRights } from "@/lib/question-rights";
import { HAS_FIGURE_IF_NEEDED, signedFigureUrls } from "@/lib/figures";

type Admin = ReturnType<typeof createAdminClient>;

export type StudentQuestion = {
  id: string;
  kind: "mcq" | "numeric" | "short";
  context: string | null;
  stem: string;
  options: { label: string; text: string }[] | null;
  marks: number | null;
  unit: string | null;
  // Short-lived signed link to the question's figure, if it has one.
  figureUrl: string | null;
  // "VCAA 2024 · Section A Q27", or null if it isn't a past exam question.
  examLabel: string | null;
};

export type AttemptResult = {
  question_id: string;
  response: string;
  correct: boolean;
  feedback: string;
  // The AI never marked this one (see mark-written.ts): shown as "Not marked".
  unmarked?: boolean;
  // How long the student spent on it, in milliseconds (missing on older quizzes).
  ms?: number;
  // Shown after marking:
  correct_answer: string;
};

export type Answer = {
  correct_option?: string;
  value?: number;
  unit?: string;
  tolerance_pct?: number;
  model_answer?: string;
  marking_points?: string[];
};

// Approved, current questions of the topic that this student's checkpoint can use.
export async function eligibleQuestionIds(admin: Admin, studentId: string, topicId: string): Promise<string[]> {
  let query = admin
    .from("questions")
    .select("id")
    .eq("objective_id", topicId)
    .eq("status", "approved")
    .eq("is_current", true)
    .or(HAS_FIGURE_IF_NEEDED)
    .in("kind", [...CHECKPOINT_KINDS]);
  const f = questionFilters(await questionRights(admin, studentId));
  if (f.like) query = query.like("source_ref", f.like);
  if (f.notIlike) query = query.not("source_ref", "ilike", f.notIlike);
  const { data } = await query;
  return (data ?? []).map((q) => q.id as string);
}

// Returns the student's open attempt for this topic, or starts a new one.
// Null if the topic doesn't have enough questions yet.
export async function openOrStartAttempt(
  admin: Admin,
  studentId: string,
  topicId: string,
): Promise<string | null> {
  const { data: recent } = await admin
    .from("checkpoint_attempts")
    .select("id, status, question_ids")
    .eq("student_id", studentId)
    .eq("objective_id", topicId)
    .order("created_at", { ascending: false })
    .limit(1);
  const last = recent?.[0];
  if (last?.status === "open") return last.id as string;

  const picked = pickCheckpoint(
    await eligibleQuestionIds(admin, studentId, topicId),
    (last?.question_ids as string[] | undefined) ?? [],
  );
  if (picked.length === 0) return null;
  const { data, error } = await admin
    .from("checkpoint_attempts")
    .insert({ student_id: studentId, objective_id: topicId, question_ids: picked })
    .select("id")
    .single();
  if (error || !data) return null;
  return data.id as string;
}

// The attempt's questions WITHOUT answers, in order.
export async function questionsForStudent(admin: Admin, questionIds: string[]): Promise<StudentQuestion[]> {
  const { data } = await admin
    .from("questions")
    .select("id, kind, context, stem, options, marks, answer, figure_path, source_ref")
    .in("id", questionIds);
  const byId = new Map((data ?? []).map((q) => [q.id as string, q]));
  const figures = await signedFigureUrls(admin, (data ?? []).map((q) => q.figure_path as string | null));
  return questionIds
    .map((id) => byId.get(id))
    .filter((q) => q !== undefined)
    .map((q) => ({
      id: q.id as string,
      kind: q.kind as StudentQuestion["kind"],
      context: (q.context as string | null) ?? null,
      stem: q.stem as string,
      options: (q.options as StudentQuestion["options"]) ?? null,
      marks: (q.marks as number | null) ?? null,
      // Only the unit is shown (so students know what to give), never the value.
      unit: q.kind === "numeric" ? ((q.answer as Answer).unit ?? null) || null : null,
      figureUrl: q.figure_path ? (figures.get(q.figure_path as string) ?? null) : null,
      examLabel: examLabel(q.source_ref as string | null),
    }));
}

export function correctAnswerText(kind: string, answer: Answer): string {
  if (kind === "mcq") return `${answer.correct_option}`;
  if (kind === "numeric")
    return [`${answer.value}${answer.unit ? ` ${answer.unit}` : ""}`, answer.model_answer]
      .filter(Boolean)
      .join(". ");
  return answer.model_answer || (answer.marking_points ?? []).join("; ");
}

// Marks an open attempt. MCQ and numeric by code; short answers by the cheap
// AI model in one call. Saves the results, raises safety flags, and moves the
// topic to "checkpoint_passed" on 100%.
export async function markAttempt(input: {
  admin: Admin;
  attemptId: string;
  studentId: string;
  responses: Map<string, string>;
  times: Map<string, number>;
}): Promise<{ ok: true; passed: boolean; concern: boolean } | { ok: false; paused: boolean }> {
  const { admin, attemptId, studentId, responses, times } = input;
  const { data: attempt } = await admin
    .from("checkpoint_attempts")
    .select("id, student_id, objective_id, question_ids, status")
    .eq("id", attemptId)
    .maybeSingle();
  if (!attempt || attempt.student_id !== studentId || attempt.status !== "open")
    return { ok: false, paused: false };

  const ids = attempt.question_ids as string[];
  const { data: rows } = await admin
    .from("questions")
    .select("id, kind, context, stem, answer")
    .in("id", ids);
  const byId = new Map((rows ?? []).map((q) => [q.id as string, q]));

  const results: AttemptResult[] = [];
  const written: { index: number; context: string | null; stem: string; answer: Answer; response: string }[] = [];
  for (const id of ids) {
    const q = byId.get(id);
    if (!q) continue;
    const answer = q.answer as Answer;
    const response = (responses.get(id) ?? "").trim().slice(0, 3000);
    const result: AttemptResult = {
      question_id: id,
      response,
      correct: false,
      feedback: "",
      correct_answer: correctAnswerText(q.kind as string, answer),
    };
    const ms = times.get(id);
    if (ms !== undefined) result.ms = ms;
    if (q.kind === "mcq") {
      result.correct = mcqCorrect(answer.correct_option ?? "", response);
      result.feedback = mcqFeedback(result.correct, answer.model_answer);
    } else if (q.kind === "numeric")
      result.correct = numericCorrect(Number(answer.value), Number(answer.tolerance_pct ?? 2), response);
    else if (response)
      written.push({ index: results.length, context: q.context as string | null, stem: q.stem as string, answer, response });
    else result.feedback = "No answer given.";
    results.push(result);
  }

  let concern = false;
  if (written.length > 0) {
    try {
      const ask = async (items: typeof written) => {
        const reply = await askClaudeJson<{ answers: MarkedAnswer[] }>(
          {
            purpose: "mark_checkpoint",
            tier: "cheap",
            use: "marking",
            user: { id: studentId, role: "student" },
            instructions: MARK_ANSWERS_INSTRUCTIONS,
            prompt: buildMarkAnswersPrompt(
              items.map((w) => ({
                context: w.context,
                stem: w.stem,
                modelAnswer: w.answer.model_answer ?? "",
                markingPoints: w.answer.marking_points ?? [],
                response: w.response,
              })),
            ),
            maxTokens: 3000,
          },
          MARKED_ANSWERS_SCHEMA,
        );
        return reply.answers;
      };
      const marks = await markWritten(written, ask);
      concern = marks.some((m) => m?.concern);
      // Something wasn't marked: ask the student to submit again (the attempt
      // stays open). With a concern we carry on, so the help message and the
      // mentor's flag aren't held up.
      if (!concern && marks.includes(null)) return { ok: false, paused: false };
      written.forEach((w, i) => {
        const mark = marks[i];
        results[w.index].correct = mark?.correct ?? false;
        if (!mark) results[w.index].unmarked = true;
        results[w.index].feedback = mark
          ? mark.feedback.trim().slice(0, 400)
          : "This answer couldn't be marked this time. Compare it with the answer above.";
      });
    } catch (error) {
      if (!(error instanceof AiPausedError) && !(error instanceof AiAnswerError))
        console.error("checkpoint marking failed");
      // Leave the attempt open so the student can submit again.
      return { ok: false, paused: error instanceof AiPausedError };
    }
  }

  const score = results.filter((r) => r.correct).length;
  const passed = results.length > 0 && score === results.length;
  await admin
    .from("checkpoint_attempts")
    .update({
      status: "marked",
      results,
      score,
      total: results.length,
      passed,
      marked_at: new Date().toISOString(),
    })
    .eq("id", attempt.id);

  if (concern) {
    await admin.from("safety_flags").insert({
      student_id: studentId,
      source: "checkpoint",
      source_id: attempt.id,
      reason: "An answer in a checkpoint quiz may show distress. Please check in with the student.",
    });
  }

  if (passed) {
    const { data: progress } = await admin
      .from("topic_progress")
      .select("stage")
      .eq("student_id", studentId)
      .eq("objective_id", attempt.objective_id)
      .maybeSingle();
    const stage = (progress?.stage ?? "locked") as Stage;
    if (!reached(stage, "checkpoint_passed")) {
      // Upsert: with the notes step off (NOTES_REQUIRED), the student may not
      // have a progress row for this topic yet.
      await admin.from("topic_progress").upsert(
        {
          student_id: studentId,
          objective_id: attempt.objective_id,
          stage: "checkpoint_passed",
          checkpoint_passed_at: new Date().toISOString(),
        },
        { onConflict: "student_id,objective_id" },
      );
    }
  }
  return { ok: true, passed, concern };
}
