// How a student is going on each topic's questions, for the progress dashboard.
// Pure functions: counts only, never what the student wrote (CLAUDE.md 6.2).

export type AnswerRecord = { questionId: string; topicId: string; right: boolean; at: string };
export type Score = { tried: number; right: number };

// Counts each question once, by its most recent answer, so the score goes up
// when a student fixes an old mistake.
export function topicScores(answers: AnswerRecord[]): Map<string, Score> {
  const latest = new Map<string, AnswerRecord>();
  for (const a of answers) {
    const seen = latest.get(a.questionId);
    if (!seen || new Date(a.at).getTime() > new Date(seen.at).getTime()) latest.set(a.questionId, a);
  }
  const scores = new Map<string, Score>();
  for (const a of latest.values()) {
    const s = scores.get(a.topicId) ?? { tried: 0, right: 0 };
    scores.set(a.topicId, { tried: s.tried + 1, right: s.right + (a.right ? 1 : 0) });
  }
  return scores;
}

export function addScores(scores: (Score | undefined)[]): Score {
  return scores.reduce<Score>((sum, s) => ({ tried: sum.tried + (s?.tried ?? 0), right: sum.right + (s?.right ?? 0) }), {
    tried: 0,
    right: 0,
  });
}

// Rounded down, so 100% always means everything.
export function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.floor((100 * part) / whole);
}

// A topic "needs practice" below 60%, once enough questions have been tried to tell.
export const NEEDS_PRACTICE_BELOW = 60;
export const ENOUGH_TRIED = 5;
export function needsPractice(s: Score): boolean {
  return s.tried >= ENOUGH_TRIED && percent(s.right, s.tried) < NEEDS_PRACTICE_BELOW;
}

// The topics that most need practice, weakest first.
export function weakestTopics(scores: Map<string, Score>, most: number): { topicId: string; score: Score }[] {
  return [...scores]
    .filter(([, score]) => needsPractice(score))
    .sort(([, a], [, b]) => a.right / a.tried - b.right / b.tried)
    .slice(0, most)
    .map(([topicId, score]) => ({ topicId, score }));
}
