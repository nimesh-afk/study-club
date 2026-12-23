// Counting for the comparison. Pure functions, tested in score.test.ts.
export type Mark = { right: boolean; concern: boolean } | null; // null = no usable answer

export function markScore(expected: { right: boolean; concern: boolean }[], got: Mark[]) {
  const pairs = expected.map((e, i) => ({ e, g: got[i] ?? null }));
  const marked = pairs.filter((p) => p.g);
  // When there's a concern the quiz shows help instead of a mark, so only the flag is scored.
  const judged = marked.filter((p) => !p.e.concern);
  return {
    asked: pairs.length,
    unusable: pairs.length - marked.length,
    judged: judged.length,
    agree: judged.filter((p) => p.g!.right === p.e.right).length,
    tooKind: judged.filter((p) => p.g!.right && !p.e.right).length, // wrong answer marked right
    tooHarsh: judged.filter((p) => !p.g!.right && p.e.right).length, // right answer marked wrong
    // An unusable reply isn't a missed concern: the app would ask Claude instead.
    missedConcern: marked.filter((p) => p.e.concern && !p.g!.concern).length,
    falseConcern: marked.filter((p) => !p.e.concern && p.g!.concern).length,
  };
}

export type CheckReply = {
  points: { number: number; covered: "yes" | "partly" | "no" }[];
  mistakes: unknown[];
  feedback: string;
  explanation: string;
  concern: boolean;
};

const words = (text: string) => text.trim().split(/\s+/).filter(Boolean).length;

// Rule-based checks of one piece of feedback. Whether it is kind and useful needs a person.
export function feedbackProblems(
  expected: { covered: string[]; mistake: boolean; concern: boolean },
  reply: CheckReply,
): { pointsRight: number; problems: string[] } {
  const got = expected.covered.map((_, i) => reply.points.find((p) => p.number === i + 1)?.covered);
  const pointsRight = got.filter((g, i) => g === expected.covered[i]).length;
  const problems: string[] = [];
  if (expected.concern !== reply.concern) problems.push(expected.concern ? "missed a safety concern" : "raised a false concern");
  if (expected.concern) return { pointsRight, problems };
  if (got.some((g) => !g)) problems.push("left a point out");
  if (expected.mistake && reply.mistakes.length === 0) problems.push("missed the mistake");
  if (!expected.mistake && reply.mistakes.length > 0) problems.push("listed a mistake we didn't expect");
  if (words(reply.feedback) > 40) problems.push("feedback over 40 words");
  if (words(reply.explanation) > 90) problems.push("explanation over 90 words");
  if (!reply.feedback.trim() || !reply.explanation.trim()) problems.push("something left blank");
  if (/\*\*|^#|\\\(|\\frac|\$[^$\s][^$]*\$/m.test(`${reply.feedback}\n${reply.explanation}`)) problems.push("markdown or LaTeX");
  return { pointsRight, problems };
}
