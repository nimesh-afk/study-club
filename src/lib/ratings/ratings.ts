// Question difficulty and student ratings, worked out from answers (CLAUDE.md 9,
// 17 Dec 2026). Pure functions with tests; nothing is stored, so changing a rule
// here re-rates everything.
//
// It works like chess ratings. Every student starts at 1000 and every question
// starts at an estimate. A right answer moves the student up and the question
// down; a wrong one does the opposite. A surprising result moves them further.

import { median } from "./times.ts";

export type Level = 1 | 2 | 3 | 4 | 5;
export const LEVEL_LABEL: Record<Level, string> = { 1: "Easy", 2: "Fairly easy", 3: "Medium", 4: "Hard", 5: "Very hard" };

export type RatedQuestion = {
  id: string;
  kind: "mcq" | "numeric" | "short" | "extended";
  marks: number | null;
  markingPoints: number;
  // Characters in the context and question, and whether the options are numbers.
  length: number;
  numberOptions: boolean;
  fromExam: boolean;
  // Percentage of all VCE students who got full marks, for past exam questions (null if unknown).
  statePct?: number | null;
};

// One answer. `right` is null when it can't be used (the student marked it
// themselves, or the AI never marked it).
export type RatedAnswer = { studentId: string; questionId: string; right: boolean | null; at: string; ms?: number | null };
type FirstTry = RatedAnswer & { right: boolean };

export type QuestionRating = {
  level: Level;
  rating: number;
  // First tries, how many were right, and whether results (not the estimate) now decide the level.
  tries: number;
  right: number;
  fromResults: boolean;
  statePct: number | null;
  // Several students tried it and nobody was right: its answer may be wrong.
  checkAnswer: boolean;
  // The middle (median) time students took on their first try, if any were timed.
  typicalMs: number | null;
};

export type StudentRating = {
  rating: number;
  tries: number;
  right: number;
  // Enough first tries for the rating to mean something.
  settled: boolean;
  // Change over the last TREND_DAYS days (null until there's enough to compare).
  change: number | null;
};

const START = 1000;
const LEVEL_STEP = 200; // rating points between difficulty levels
export const STUDENT_MIN_TRIES = 30;
export const QUESTION_MIN_TRIES = 20;
const CHECK_ANSWER_TRIES = 3;
export const TREND_DAYS = 28;

const clampLevel = (n: number) => Math.min(5, Math.max(1, Math.round(n))) as Level;

// The starting estimate, from the type of question, its marks and its length.
export function estimateLevel(q: RatedQuestion): Level {
  const steps = Math.max(q.marks ?? 1, q.markingPoints);
  switch (q.kind) {
    case "mcq": {
      const base = q.numberOptions ? 3 : q.length < 110 && !q.fromExam ? 1 : 2;
      return clampLevel(base + (q.length > 400 ? 1 : 0));
    }
    case "numeric":
      return clampLevel(steps + 1);
    case "short":
      return clampLevel(steps <= 1 ? 2 : steps <= 3 ? 3 : steps);
    case "extended":
      return steps <= 4 ? 4 : 5;
  }
}

// Where a question starts: from the state's results if we have them, otherwise
// from the estimate. The average VCE student counts as 1000, so a question half
// the state got right starts at 1000 (medium), and one that 10% got right near 1400.
export function startRating(q: RatedQuestion): number {
  if (q.statePct == null) return START + (estimateLevel(q) - 3) * LEVEL_STEP;
  const p = Math.min(98, Math.max(2, q.statePct)) / 100;
  return START + 400 * Math.log10((1 - p) / p);
}

// Only a student's first try at each question counts: the app shows the answer
// afterwards. If the first try can't be used, later ones don't count either.
export function firstTries(answers: RatedAnswer[]): FirstTry[] {
  const seen = new Set<string>();
  const out: FirstTry[] = [];
  const inOrder = [...answers].sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  for (const a of inOrder) {
    const key = `${a.studentId}|${a.questionId}`;
    if (seen.has(key)) continue;
    seen.add(key);
    if (a.right !== null) out.push({ ...a, right: a.right });
  }
  return out;
}

export function rate(
  questions: RatedQuestion[],
  answers: RatedAnswer[],
  now: Date = new Date(),
): { questions: Map<string, QuestionRating>; students: Map<string, StudentRating> } {
  const qs = new Map(
    questions.map((q) => [q.id, { rating: startRating(q), statePct: q.statePct ?? null, tries: 0, right: 0, times: [] as number[] }]),
  );
  const students = new Map<string, { rating: number; tries: number; right: number; before: number | null }>();
  const trendStart = now.getTime() - TREND_DAYS * 24 * 60 * 60 * 1000;

  for (const a of firstTries(answers)) {
    const q = qs.get(a.questionId);
    if (!q) continue;
    const s = students.get(a.studentId) ?? { rating: START, tries: 0, right: 0, before: null };
    const expected = 1 / (1 + 10 ** ((q.rating - s.rating) / 400));
    const surprise = (a.right ? 1 : 0) - expected;
    // Students move faster at first. Questions move less the more tries they've had.
    s.rating += (s.tries < 20 ? 40 : 20) * surprise;
    q.rating -= (400 / (5 + q.tries)) * surprise;
    if (a.ms != null) q.times.push(a.ms);
    for (const x of [s, q]) {
      x.tries++;
      if (a.right) x.right++;
    }
    if (s.tries >= STUDENT_MIN_TRIES && new Date(a.at).getTime() <= trendStart) s.before = s.rating;
    students.set(a.studentId, s);
  }

  return {
    questions: new Map(
      [...qs].map(([id, q]) => [
        id,
        {
          level: clampLevel((q.rating - START) / LEVEL_STEP + 3),
          rating: Math.round(q.rating),
          tries: q.tries,
          right: q.right,
          fromResults: q.tries >= QUESTION_MIN_TRIES,
          statePct: q.statePct,
          checkAnswer: q.tries >= CHECK_ANSWER_TRIES && q.right === 0,
          typicalMs: median(q.times),
        },
      ]),
    ),
    students: new Map(
      [...students].map(([id, s]) => [
        id,
        {
          rating: Math.round(s.rating),
          tries: s.tries,
          right: s.right,
          settled: s.tries >= STUDENT_MIN_TRIES,
          change: s.before === null ? null : Math.round(s.rating) - Math.round(s.before),
        },
      ]),
    ),
  };
}

// Highest first. Equal ratings share a place. Students without enough tries get
// no place and come last.
export function rankStudents<T extends { rating: StudentRating | null }>(students: T[]): (T & { place: number | null })[] {
  const settled = students.filter((s) => s.rating?.settled).sort((a, b) => b.rating!.rating - a.rating!.rating);
  const rest = students.filter((s) => !s.rating?.settled);
  return [
    ...settled.map((s) => ({ ...s, place: settled.findIndex((o) => o.rating!.rating === s.rating!.rating) + 1 })),
    ...rest.map((s) => ({ ...s, place: null })),
  ];
}
