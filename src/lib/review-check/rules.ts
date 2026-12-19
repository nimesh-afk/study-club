// Rules for "Check with AI" on a written answer in the daily review. Pure functions.
// The AI only reports what the answer covers. The student still picks their own
// rating, so no AI call decides what comes next (CLAUDE.md 1).
import { coverageShare, type CoverageItem } from "../notes/decide.ts";
import type { ReviewRating } from "../srs/scheduler.ts";

// Checks one student can have in any 24 hours, so one student can't use up the
// club's monthly AI budget.
export const DAILY_AI_CHECKS = 30;
export const AI_CHECK_PURPOSE = "check_review";
export const AI_CHECK_MAX_CHARS = 3000;

export type Mistake = { said: string; correction: string };
export type AnswerCheck = {
  points: CoverageItem[];
  mistakes: Mistake[];
  feedback: string;
  explanation: string;
  suggested: ReviewRating;
};

// The rating we suggest. Never "easy": only the student knows how it felt.
export function suggestRating(points: CoverageItem[], mistakes: Mistake[]): ReviewRating {
  const share = coverageShare(points);
  if (share === 1 && mistakes.length === 0) return "good";
  return share >= 0.5 ? "hard" : "again";
}

// What the answer is checked against: the marking points, or the whole model
// answer for a question that has none.
export function pointsToCheck(answer: { model_answer?: string; marking_points?: string[] }): string[] {
  const points = (answer.marking_points ?? []).map((p) => p.trim()).filter(Boolean);
  if (points.length > 0) return points;
  return answer.model_answer?.trim() ? [answer.model_answer.trim()] : [];
}

const clean = (s: string) => s.trim().slice(0, 900);

// Drops blanks and keeps the AI's comments to a sensible length.
export function tidyMistakes(mistakes: Mistake[]): Mistake[] {
  return mistakes
    .map((m) => ({ said: clean(m.said), correction: clean(m.correction) }))
    .filter((m) => m.said && m.correction)
    .slice(0, 3);
}
export const tidyComment = clean;
