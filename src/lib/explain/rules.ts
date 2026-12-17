// Rules for "Teach this topic" (docs/FEYNMAN.md, part 1). Pure functions.
// The AI only reports what the explanation covers; these rules decide.
import { NOTES_PASS_SHARE, coverageShare, type CoverageItem } from "../notes/decide.ts";

export const EXPLAIN_MIN_CHARS = 150;
export const EXPLAIN_MAX_CHARS = 6000;
// The student's text is deleted this many days after it was written.
export const EXPLAIN_TEXT_DAYS = 30;

export type Mistake = { said: string; correction: string };
export type ExplainFeedback = {
  went_well: string;
  to_add: string[];
  mistakes: Mistake[];
  question: string;
};

// What's wrong with the text before it's sent to the AI, or null if it's fine.
export function explanationProblem(text: string): string | null {
  const length = text.trim().length;
  if (length < EXPLAIN_MIN_CHARS) return "Write a little more first: a few sentences at least.";
  if (length > EXPLAIN_MAX_CHARS) return "That's too long. Keep it to the main ideas (about 1,000 words at most).";
  return null;
}

// The notes rule (80% of key points, "partly" counts half) and no mistakes.
export function explanationPasses(items: CoverageItem[], mistakes: Mistake[]): boolean {
  return mistakes.length === 0 && coverageShare(items) >= NOTES_PASS_SHARE;
}

// Everything written before this moment has its text deleted.
export function textCutoff(now: Date): Date {
  return new Date(now.getTime() - EXPLAIN_TEXT_DAYS * 24 * 60 * 60 * 1000);
}

// Tidies the AI's comments: no blanks, at most two things to add, sensible lengths.
export function tidyFeedback(raw: ExplainFeedback): ExplainFeedback {
  const clean = (s: string) => s.trim().slice(0, 500);
  return {
    went_well: clean(raw.went_well),
    to_add: raw.to_add.map(clean).filter(Boolean).slice(0, 2),
    mistakes: raw.mistakes
      .map((m) => ({ said: clean(m.said), correction: clean(m.correction) }))
      .filter((m) => m.said && m.correction)
      .slice(0, 5),
    question: clean(raw.question),
  };
}
