// Is a student getting better at questions they've seen before? Compares their
// first and latest answers to the SAME questions, so it's a fair comparison.
// Pure functions. Answers students mark themselves are left out (right = null).
import type { RatedAnswer } from "./ratings.ts";
import { median } from "./times.ts";

// Fewer repeated questions than this say too little.
export const MIN_REPEATED = 5;

export type Improvement = {
  // Questions answered at least twice, and how many were right first and latest.
  repeated: number;
  firstRight: number;
  latestRight: number;
  // Multiple choice answered and timed at least twice: the middle (median) time.
  timed: number;
  firstMs: number | null;
  latestMs: number | null;
};

export function improvements(answers: RatedAnswer[], mcqIds: Set<string>): Map<string, Improvement> {
  const byPair = new Map<string, RatedAnswer[]>();
  const inOrder = answers
    .filter((a) => a.right !== null)
    .sort((a, b) => new Date(a.at).getTime() - new Date(b.at).getTime());
  for (const a of inOrder) {
    const key = `${a.studentId}|${a.questionId}`;
    byPair.set(key, [...(byPair.get(key) ?? []), a]);
  }

  const work = new Map<string, { repeated: number; firstRight: number; latestRight: number; first: number[]; latest: number[] }>();
  for (const tries of byPair.values()) {
    if (tries.length < 2) continue;
    const { studentId, questionId } = tries[0];
    const w = work.get(studentId) ?? { repeated: 0, firstRight: 0, latestRight: 0, first: [], latest: [] };
    work.set(studentId, w);
    w.repeated++;
    if (tries[0].right) w.firstRight++;
    if (tries[tries.length - 1].right) w.latestRight++;
    const times = tries.flatMap((t) => (t.ms == null ? [] : [t.ms]));
    if (mcqIds.has(questionId) && times.length >= 2) {
      w.first.push(times[0]);
      w.latest.push(times[times.length - 1]);
    }
  }
  return new Map(
    [...work].map(([id, w]) => [
      id,
      {
        repeated: w.repeated,
        firstRight: w.firstRight,
        latestRight: w.latestRight,
        timed: w.first.length,
        firstMs: median(w.first),
        latestMs: median(w.latest),
      },
    ]),
  );
}
