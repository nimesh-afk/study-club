// Flags on questions: the reasons, decisions and checks shared by the student's form,
// the mentor's page and the server actions. Pure functions, no I/O.

export const FLAG_NOTE_MAX = 600;
// Enough for a whole evening's study; stops a stuck or misused form.
export const FLAGS_PER_DAY = 30;

export const REASONS = {
  answer: "The answer looks wrong",
  marking: "My answer should be right",
  confusing: "It's confusing",
  missing: "Something is missing",
  off_course: "It's not in our course",
  other: "Something else",
} as const;
export type FlagReason = keyof typeof REASONS;

export type FlagPlace = "quiz" | "results" | "review";
const PLACES: FlagPlace[] = ["quiz", "results", "review"];

// Before the answer is shown, nobody can say it's wrong.
export function reasonsFor(answerShown: boolean): FlagReason[] {
  const all = Object.keys(REASONS) as FlagReason[];
  return answerShown ? all : all.filter((r) => r !== "answer" && r !== "marking");
}

export type FlagStatus = "open" | "fixed" | "no_change";
export const FLAG_STATUS_LABEL: Record<FlagStatus, string> = {
  open: "A mentor will check it",
  fixed: "Fixed",
  no_change: "Checked: no change needed",
};

export type FlagInput = { questionId: string; reason: FlagReason; note: string | null; place: FlagPlace };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const isId = (value: unknown): value is string => typeof value === "string" && UUID.test(value);

// Checks a flag sent by the browser. Gives a message for the student if it can't be used.
export function readFlag(input: Record<string, unknown>): FlagInput | string {
  const { questionId, reason, place } = input;
  if (!isId(questionId) || !PLACES.includes(place as FlagPlace)) return "That question wasn't found.";
  if (typeof reason !== "string" || !Object.hasOwn(REASONS, reason)) return "Please choose what's wrong.";
  const note = typeof input.note === "string" ? input.note.trim() : "";
  if (note.length > FLAG_NOTE_MAX) return `Please keep the note under ${FLAG_NOTE_MAX} characters.`;
  if (reason === "other" && !note) return "Please say what's wrong in the note.";
  return { questionId, reason: reason as FlagReason, note: note || null, place: place as FlagPlace };
}
