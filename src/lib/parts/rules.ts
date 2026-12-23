// The parts map (heat map): how a student is going on each small part of a topic.
// Pure functions, no I/O. Counts only, never what the student wrote (CLAUDE.md 6.2).
import type { QueueCard } from "../srs/queue.ts";

export type PartAnswer = { questionId: string; right: boolean; at: string };
export type PartScore = { tried: number; right: number };

// A part shows a colour only once this many of its questions have been answered;
// before that it shows "not enough yet", so one unlucky answer doesn't paint it red.
export const ENOUGH_FOR_COLOUR = 3;
// Bands, by the share of its questions answered right (each question by its latest answer).
export const RED_BELOW = 60; // the same line as "needs practice" for a topic
export const GREEN_FROM = 85;

export type PartLevel = "untried" | "few" | "red" | "amber" | "green";

// Each question counts once, by its most recent answer (quiz or daily review), for every
// part it is tagged with. So fixing an old mistake turns a part greener.
export function partScores(answers: PartAnswer[], partsOf: Map<string, string[]>): Map<string, PartScore> {
  const latest = new Map<string, PartAnswer>();
  for (const a of answers) {
    const seen = latest.get(a.questionId);
    if (!seen || new Date(a.at).getTime() > new Date(seen.at).getTime()) latest.set(a.questionId, a);
  }
  const scores = new Map<string, PartScore>();
  for (const a of latest.values()) {
    for (const part of partsOf.get(a.questionId) ?? []) {
      const s = scores.get(part) ?? { tried: 0, right: 0 };
      scores.set(part, { tried: s.tried + 1, right: s.right + (a.right ? 1 : 0) });
    }
  }
  return scores;
}

export function partLevel(score: PartScore | undefined): PartLevel {
  if (!score || score.tried === 0) return "untried";
  if (score.tried < ENOUGH_FOR_COLOUR) return "few";
  const pct = (100 * score.right) / score.tried;
  if (pct < RED_BELOW) return "red";
  if (pct < GREEN_FROM) return "amber";
  return "green";
}

// Practising one part: the student's cards for that part's questions, one each, in this order:
//   1. cards answered today that are due again (missed ones come back after 10 minutes);
//   2. cards not answered today, the most overdue (or soonest due) first.
// Cards answered today and not due again are left out, so a practice can't loop on the same
// question. Cards that aren't due yet can be practised early; the schedule then moves on from
// that answer as usual (FSRS allows early reviews).
export function partQueue<C extends QueueCard>(cards: C[], answeredToday: Set<string>, now: Date): C[] {
  const time = (c: C) => new Date(c.due).getTime();
  const byDue = (a: C, b: C) => time(a) - time(b);
  const again = cards.filter((c) => answeredToday.has(c.id) && time(c) <= now.getTime()).sort(byDue);
  const fresh = cards.filter((c) => !answeredToday.has(c.id)).sort(byDue);
  return [...again, ...fresh];
}

// A practice has the same number of questions as a daily review session.
export function practiceLeft(answeredInPracticeToday: number, ready: number, sessionSize: number, startedAfter: number | null) {
  const into = answeredInPracticeToday % sessionSize;
  const finished = answeredInPracticeToday > 0 && into === 0 && startedAfter !== answeredInPracticeToday;
  return { left: finished ? 0 : Math.min(sessionSize - into, ready), finished };
}
