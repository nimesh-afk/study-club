// Server-only daily review jobs (CLAUDE.md 1 step 3). Cards and review logs are
// written by server code with the admin client, always for one student who has
// already been checked (requireRole). Questions are mentor-only in the
// database, so they're read here too; answers only go to the browser after the
// student has answered.
import { createAdminClient } from "@/lib/supabase/admin";
import { allRows } from "@/lib/supabase/all-rows";
import { correctAnswerText, type Answer } from "@/lib/checkpoint/service";
import { mcqCorrect, numericCorrect } from "@/lib/checkpoint/rules";
import { reached, type Stage } from "@/lib/progress/stages";
import { applyRating, newCardSchedule, ratingForResult, type CardSchedule, type ReviewRating } from "./scheduler";
import { queuesBySubject, startOfDay, type DailyQueue, type TodayLog } from "./queue";
import { nextDeckStage, type SecureCard } from "./secure";
import { examLabel } from "@/lib/exam-label";
import { questionFilters, mayShow, questionRights, type QuestionRights } from "@/lib/question-rights";
import { HAS_FIGURE_IF_NEEDED, signedFigureUrls } from "@/lib/figures";

type Admin = ReturnType<typeof createAdminClient>;

const CARD_COLUMNS =
  "id, student_id, question_id, objective_id, due, stability, difficulty, elapsed_days, scheduled_days, learning_steps, reps, lapses, state, last_review";

type CardRow = CardSchedule & { id: string; student_id: string; question_id: string; objective_id: string };

// Questions the review can use: approved, current, with a topic, with their figure if
// they need one, and only what the student's question rights allow.
function reviewableQuestions(admin: Admin, exams: QuestionRights, columns: string, options?: { count: "exact"; head: true }) {
  let query = admin
    .from("questions")
    .select(columns, options)
    .eq("status", "approved")
    .eq("is_current", true)
    .not("objective_id", "is", null)
    .or(HAS_FIGURE_IF_NEEDED);
  const f = questionFilters(exams);
  if (f.like) query = query.like("source_ref", f.like);
  if (f.notIlike) query = query.not("source_ref", "ilike", f.notIlike);
  return query;
}

// The same rule for a question that came with a card: retired questions, and ones
// that lost their figure, are skipped.
type QuestionStatus = {
  status: string;
  is_current: boolean;
  needs_figure: boolean;
  figure_path: string | null;
  source_ref: string | null;
};
function isUsable(q: QuestionStatus, exams: QuestionRights): boolean {
  return mayShow(q.source_ref, exams) && q.status === "approved" && q.is_current && (!q.needs_figure || q.figure_path !== null);
}

async function insertMissingCards(
  admin: Admin,
  studentId: string,
  questions: { id: string; objective_id: string }[],
  addedFrom: "checkpoint_pass" | "checkpoint_wrong",
  now: Date,
) {
  if (questions.length === 0) return;
  const rows = questions.map((q) => ({
    student_id: studentId,
    question_id: q.id,
    objective_id: q.objective_id,
    added_from: addedFrom,
    ...newCardSchedule(now),
  }));
  // Existing cards keep their schedule.
  await admin.from("cards").upsert(rows, { onConflict: "student_id,question_id", ignoreDuplicates: true });
}

// Makes sure the student's deck has every card it should (safe to run often):
//   * every question a checkpoint got wrong (CLAUDE.md 1 step 2);
//   * every reviewable question of each topic past its checkpoint, including
//     questions approved later;
// and brings each topic's stage up to date (a topic that just passed its checkpoint
// moves to "Practising").
export async function ensureDeck(admin: Admin, studentId: string, now = new Date()): Promise<void> {
  const [exams, { data: progress }, attempts, existing] = await Promise.all([
    questionRights(admin, studentId),
    admin.from("topic_progress").select("objective_id, stage").eq("student_id", studentId),
    allRows<{ results: { question_id: string; correct: boolean }[] | null }>((from, to) =>
      admin
        .from("checkpoint_attempts")
        .select("results")
        .eq("student_id", studentId)
        .eq("status", "marked")
        .order("id")
        .range(from, to),
    ),
    allRows<{ question_id: string }>((from, to) =>
      admin.from("cards").select("question_id").eq("student_id", studentId).order("id").range(from, to),
    ),
  ]);
  const have = new Set(existing.map((c) => c.question_id));

  const wrongIds = new Set<string>();
  for (const a of attempts)
    for (const r of a.results ?? [])
      if (!r.correct && !have.has(r.question_id)) wrongIds.add(r.question_id);

  const deckTopics = (progress ?? [])
    .filter((p) => reached(p.stage as Stage, "checkpoint_passed"))
    .map((p) => p.objective_id as string);

  type Q = { id: string; objective_id: string };
  const [{ data: wrongData }, topicQuestions] = await Promise.all([
    wrongIds.size
      ? reviewableQuestions(admin, exams, "id, objective_id").in("id", [...wrongIds])
      : Promise.resolve({ data: [] }),
    deckTopics.length
      ? allRows<Q>((from, to) =>
          reviewableQuestions(admin, exams, "id, objective_id").in("objective_id", deckTopics).order("id").range(from, to),
        )
      : Promise.resolve([] as Q[]),
  ]);
  const wrong = (wrongData ?? []) as unknown as Q[];

  await insertMissingCards(admin, studentId, wrong.filter((q) => !have.has(q.id)), "checkpoint_wrong", now);
  await insertMissingCards(
    admin,
    studentId,
    topicQuestions.filter((q) => !have.has(q.id) && !wrongIds.has(q.id)),
    "checkpoint_pass",
    now,
  );

  await refreshDeckStages(admin, studentId, now);
}

// Today's queue for each subject the student has cards in (key: subject id).
// Cards whose question was retired (or lost its figure) are skipped.
export async function loadQueues(admin: Admin, studentId: string, now = new Date()): Promise<Map<string, DailyQueue>> {
  type Row = {
    id: string;
    objective_id: string;
    state: number;
    due: string;
    questions: QuestionStatus & { source_seq: number | null };
    objectives: { subject_id: string };
  };
  const [exams, cards, logs] = await Promise.all([
    questionRights(admin, studentId),
    allRows<Row>((from, to) =>
      admin
        .from("cards")
        .select(
          "id, objective_id, state, due, questions!inner(status, is_current, needs_figure, figure_path, source_ref, source_seq), objectives!inner(subject_id)",
        )
        .eq("student_id", studentId)
        .order("id")
        .range(from, to),
    ),
    allRows<TodayLog>((from, to) =>
      admin
        .from("review_logs")
        .select("card_id, reviewed_at, state")
        .eq("student_id", studentId)
        .gte("reviewed_at", startOfDay(now).toISOString())
        .order("id")
        .range(from, to),
    ),
  ]);
  // New cards are all due at once, so they keep this order: the paper's, with part a before part b.
  cards.sort((a, b) => (a.questions.source_seq ?? 0) - (b.questions.source_seq ?? 0));
  const live = cards
    .filter((c) => isUsable(c.questions, exams))
    .map((c) => ({ id: c.id, objective_id: c.objective_id, state: c.state, due: c.due, subject_id: c.objectives.subject_id }));
  return queuesBySubject(live, logs, now);
}

// How many questions a subject has that this student can be shown, for today's target.
export async function countQuestions(admin: Admin, studentId: string, subjectId: string): Promise<number> {
  const exams = await questionRights(admin, studentId);
  const { count } = await reviewableQuestions(admin, exams, "id", { count: "exact", head: true }).eq("subject_id", subjectId);
  return count ?? 0;
}

export type ReviewQuestion = {
  cardId: string;
  questionId: string; // for flagging it
  reps: number;
  kind: "mcq" | "numeric" | "short" | "extended";
  context: string | null;
  stem: string;
  options: { label: string; text: string }[] | null;
  marks: number | null;
  unit: string | null;
  figureUrl: string | null;
  // "VCAA 2024 · Section A Q27", or null if it isn't a past exam question.
  examLabel: string | null;
  topicTitle: string;
};

// The question on a card, WITHOUT its answer.
export async function questionForCard(admin: Admin, studentId: string, cardId: string): Promise<ReviewQuestion | null> {
  const { data: card } = await admin
    .from("cards")
    .select("id, student_id, reps, question_id")
    .eq("id", cardId)
    .maybeSingle();
  if (!card || card.student_id !== studentId) return null;
  const { data: q } = await admin
    .from("questions")
    .select("id, kind, context, stem, options, marks, answer, figure_path, source_ref, objectives(title, statement)")
    .eq("id", card.question_id)
    .maybeSingle();
  if (!q) return null;
  const topic = q.objectives as unknown as { title: string | null; statement: string } | null;
  const figurePath = (q.figure_path as string | null) ?? null;
  const figureUrl = figurePath ? ((await signedFigureUrls(admin, [figurePath])).get(figurePath) ?? null) : null;
  return {
    cardId: card.id as string,
    questionId: card.question_id as string,
    reps: card.reps as number,
    kind: q.kind as ReviewQuestion["kind"],
    context: (q.context as string | null) ?? null,
    stem: q.stem as string,
    options: (q.options as ReviewQuestion["options"]) ?? null,
    marks: (q.marks as number | null) ?? null,
    unit: q.kind === "numeric" ? ((q.answer as Answer).unit ?? null) || null : null,
    figureUrl,
    examLabel: examLabel(q.source_ref as string | null),
    topicTitle: topic?.title ?? topic?.statement ?? "",
  };
}

// Loads a card that must be the student's and in today's queue for its subject, plus its question.
async function cardInQueue(admin: Admin, studentId: string, cardId: string, reps: number, now: Date) {
  const queues = await loadQueues(admin, studentId, now);
  if (![...queues.values()].some((q) => q.cards.some((c) => c.id === cardId))) return null;
  const { data: card } = await admin.from("cards").select(CARD_COLUMNS).eq("id", cardId).maybeSingle();
  if (!card || card.student_id !== studentId || card.reps !== reps) return null;
  const { data: q } = await admin
    .from("questions")
    .select("kind, answer, context, stem, figure_path")
    .eq("id", card.question_id)
    .maybeSingle();
  if (!q) return null;
  return {
    card: card as CardRow,
    kind: q.kind as string,
    answer: q.answer as Answer,
    context: (q.context as string | null) ?? null,
    stem: q.stem as string,
    hasFigure: q.figure_path !== null,
  };
}

export type Revealed = { correctAnswer: string; modelAnswer: string; markingPoints: string[] };

function reveal(kind: string, answer: Answer): Revealed {
  return {
    correctAnswer: correctAnswerText(kind, answer),
    modelAnswer: answer.model_answer ?? "",
    markingPoints: answer.marking_points ?? [],
  };
}

// A written question in the student's queue, with its answer, for the AI check.
export async function writtenInQueue(admin: Admin, studentId: string, cardId: string, reps: number) {
  const found = await cardInQueue(admin, studentId, cardId, reps, new Date());
  if (!found || (found.kind !== "short" && found.kind !== "extended")) return null;
  return { ...found, revealed: reveal(found.kind, found.answer) };
}

// Written questions: show the model answer so the student can rate themselves.
// Nothing is saved until they rate.
export async function revealWritten(
  admin: Admin,
  studentId: string,
  cardId: string,
  reps: number,
): Promise<Revealed | null> {
  return (await writtenInQueue(admin, studentId, cardId, reps))?.revealed ?? null;
}

export type ReviewOutcome = { correct: boolean | null; revealed: Revealed };

// Records one review. MCQ and numeric are marked here (right = Good, wrong =
// Again); written answers use the student's own rating.
export async function recordReview(input: {
  admin: Admin;
  studentId: string;
  cardId: string;
  reps: number;
  response?: string;
  rating?: ReviewRating;
  ms: number | null;
}): Promise<ReviewOutcome | null> {
  const { admin, studentId, cardId, reps } = input;
  const now = new Date();
  const found = await cardInQueue(admin, studentId, cardId, reps, now);
  if (!found) return null;
  const { card, kind, answer } = found;

  let correct: boolean | null = null;
  let rating: ReviewRating;
  if (kind === "mcq" || kind === "numeric") {
    const response = (input.response ?? "").trim().slice(0, 200);
    correct =
      kind === "mcq"
        ? mcqCorrect(answer.correct_option ?? "", response)
        : numericCorrect(Number(answer.value), Number(answer.tolerance_pct ?? 2), response);
    rating = ratingForResult(correct);
  } else {
    if (!input.rating) return null;
    rating = input.rating;
  }

  const next = applyRating(card, rating, now);
  // Only update if nobody reviewed this card in the meantime (double submit).
  const { data: updated } = await admin
    .from("cards")
    .update(next.card)
    .eq("id", card.id)
    .eq("reps", card.reps)
    .select("id");
  if (!updated || updated.length === 0) return null;

  await admin.from("review_logs").insert({ card_id: card.id, student_id: studentId, correct, answer_ms: input.ms, ...next.log });
  await refreshDeckStages(admin, studentId, now, card.objective_id);
  return { correct, revealed: reveal(kind, answer) };
}

// Moves each topic in the student's deck between Practising and Secure (CLAUDE.md 1
// "Topic progress"). Time alone can end Secure, so pages that show a student's stages
// to a parent or mentor run this first: the student may not have opened the app.
// The caller must have checked that the person may see this student.
export async function refreshDeckStages(admin: Admin, studentId: string, now: Date, topicId?: string): Promise<void> {
  let topics = admin
    .from("topic_progress")
    .select("objective_id, stage")
    .eq("student_id", studentId)
    .in("stage", ["checkpoint_passed", "practising", "secure"]);
  if (topicId) topics = topics.eq("objective_id", topicId);
  const { data: progress } = await topics;
  if (!progress || progress.length === 0) return;

  const exams = await questionRights(admin, studentId);
  const cards = await allRows<SecureCard & { objective_id: string; questions: QuestionStatus }>((from, to) => {
    let query = admin
      .from("cards")
      .select("objective_id, scheduled_days, due, questions!inner(status, is_current, needs_figure, figure_path, source_ref)")
      .eq("student_id", studentId);
    if (topicId) query = query.eq("objective_id", topicId);
    return query.order("id").range(from, to);
  });
  const byTopic = new Map<string, SecureCard[]>();
  for (const c of cards) if (isUsable(c.questions, exams)) byTopic.set(c.objective_id, [...(byTopic.get(c.objective_id) ?? []), c]);

  await Promise.all(
    progress.map(async (p) => {
      const stage = nextDeckStage(p.stage, byTopic.get(p.objective_id) ?? [], now);
      if (!stage) return;
      await admin
        .from("topic_progress")
        .update({ stage, ...(stage === "secure" ? { secure_at: now.toISOString() } : {}) })
        .eq("student_id", studentId)
        .eq("objective_id", p.objective_id)
        .eq("stage", p.stage);
    }),
  );
}
