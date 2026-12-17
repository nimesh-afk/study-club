// Marks one quiz's written answers with the AI and makes sure every answer
// really got a mark. `ask` makes the AI call (passed in, so this can be tested).
import type { MarkedAnswer } from "../ai/prompts/mark-answers.ts";

// The AI's entry for each item, or null if it didn't really mark it: no entry,
// or "not correct" without saying why. The AI can do this when another answer
// in the same quiz shows distress; it must never count as a wrong answer.
export function readMarks(answers: MarkedAnswer[], count: number): (MarkedAnswer | null)[] {
  return Array.from({ length: count }, (_, i) => {
    const mark = answers.find((a) => a.number === i + 1);
    if (!mark) return null;
    return mark.correct || mark.concern || mark.feedback.trim() ? mark : null;
  });
}

// Asks once for all the items, then once more for any that weren't marked.
// An item that is still unmarked stays null: the caller decides what to do.
export async function markWritten<T>(
  items: T[],
  ask: (items: T[]) => Promise<MarkedAnswer[]>,
): Promise<(MarkedAnswer | null)[]> {
  const marks = readMarks(await ask(items), items.length);
  const missing = marks.flatMap((m, i) => (m ? [] : [i]));
  if (missing.length === 0) return marks;
  try {
    const again = readMarks(await ask(missing.map((i) => items[i])), missing.length);
    missing.forEach((i, n) => (marks[i] = again[n]));
  } catch (error) {
    // Keep what we have if it includes a safety concern: that must not be lost.
    if (!marks.some((m) => m?.concern)) throw error;
  }
  return marks;
}
