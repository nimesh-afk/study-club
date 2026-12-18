// Topic stages and topic order (CLAUDE.md 1 "Topic progress"). Pure functions.

export type Stage =
  | "locked"
  | "notes_in"
  | "checkpoint_passed"
  | "practising"
  | "secure"
  | "explained";

export const STAGE_LABEL: Record<Stage, string> = {
  locked: "Not started",
  notes_in: "Notes in",
  checkpoint_passed: "Checkpoint passed",
  practising: "Practising",
  secure: "Secure",
  explained: "Explained",
};

const ORDER: Stage[] = ["locked", "notes_in", "checkpoint_passed", "practising", "secure", "explained"];

// True if `stage` is at or past `target`.
export function reached(stage: Stage, target: Stage): boolean {
  return ORDER.indexOf(stage) >= ORDER.indexOf(target);
}

// Step 1 (notes photos unlock a topic) is switched OFF for now (Dec 2026,
// CLAUDE.md 9): students go straight to the checkpoint quiz. Set to true to
// bring the notes step back; the notes code is unchanged.
export const NOTES_REQUIRED = false;

// Can the student take this topic's checkpoint quiz? With notes required, the
// notes must be in. Without them, the topic only needs to be open (see below).
export function canTakeCheckpoint(stage: Stage, topicOpen: boolean): boolean {
  if (reached(stage, "notes_in")) return true;
  return !NOTES_REQUIRED && topicOpen;
}

// Can the student start this topic? A topic marked "keep in order" (locked)
// needs every earlier approved topic of the subject past its checkpoint.
export function canStartTopic(
  topic: { id: string; locked: boolean; sort_order: number },
  subjectTopics: { id: string; sort_order: number }[],
  stageOf: (topicId: string) => Stage,
): boolean {
  if (!topic.locked) return true;
  return subjectTopics
    .filter((t) => t.sort_order < topic.sort_order)
    .every((t) => reached(stageOf(t.id), "checkpoint_passed"));
}

// The next quiz to suggest in a subject: the first topic, in topic order, that is
// open and not passed yet. Any open topic can still be taken.
export function nextQuizTopic<T extends Parameters<typeof canStartTopic>[0]>(
  topics: T[],
  stageOf: (topicId: string) => Stage,
): T | undefined {
  return topics.find((t) => !reached(stageOf(t.id), "checkpoint_passed") && canStartTopic(t, topics, stageOf));
}
