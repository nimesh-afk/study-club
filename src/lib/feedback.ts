// Suggestions about the app itself: the choices and rules shared by the form,
// the answers page and the server actions. Pure functions, no I/O.
import type { Role } from "./auth";

export const FEEDBACK_MAX_CHARS = 1500;
export const REPLY_MAX_CHARS = 1000;
// Enough for anyone with a lot of ideas; stops a stuck or misused form.
export const FEEDBACK_PER_DAY = 20;
// How long a new answer is pointed out on the sender's home page.
export const ANSWER_NEWS_DAYS = 7;

export const WHOLE_APP = "The whole app";

const AREAS: Record<Role, string[]> = {
  student: [WHOLE_APP, "Home page", "Quizzes", "Daily review", "Teach this topic", "Progress and rating", "Something new"],
  parent: [WHOLE_APP, "Parent page", "Something new"],
  mentor: [WHOLE_APP, "Topics and questions", "Students and ranking", "Notes and explanations", "Something new"],
  admin: [],
};
export const areasFor = (role: Role): string[] => AREAS[role];

// The area to start on, from the page the person came from.
export function areaFromPath(role: Role, path: string): string {
  if (role === "student") {
    if (path.endsWith("/checkpoint")) return "Quizzes";
    if (path.endsWith("/explain")) return "Teach this topic";
    if (path.startsWith("/student/review")) return "Daily review";
    if (path === "/student") return "Home page";
  }
  if (role === "parent" && path.startsWith("/parent")) return "Parent page";
  if (role === "mentor") {
    if (/^\/mentor\/(objectives|questions|sources)/.test(path)) return "Topics and questions";
    if (/^\/mentor\/(students|ranking)/.test(path)) return "Students and ranking";
    if (/^\/mentor\/(notes|explanations)/.test(path)) return "Notes and explanations";
  }
  return WHOLE_APP;
}

export const STATUSES = ["new", "planned", "done", "not_now"] as const;
export type FeedbackStatus = (typeof STATUSES)[number];
export const STATUS_LABEL: Record<FeedbackStatus, string> = {
  new: "Waiting for an answer",
  planned: "Planned",
  done: "Done",
  not_now: "Not for now",
};
export const STATUS_STYLE: Record<FeedbackStatus, string> = {
  new: "bg-zinc-100 text-zinc-700",
  planned: "bg-amber-100 text-amber-900",
  done: "bg-green-100 text-green-900",
  not_now: "bg-zinc-100 text-zinc-700",
};
export const isStatus = (value: string): value is FeedbackStatus => (STATUSES as readonly string[]).includes(value);

// What's wrong with a suggestion, in words for the sender. Null if it can be sent.
export function feedbackProblem(role: Role, area: string, body: string): string | null {
  if (!areasFor(role).includes(area)) return "Please choose which part of the app it's about.";
  if (body.length === 0) return "Please write your suggestion first.";
  if (body.length > FEEDBACK_MAX_CHARS) return `Please keep it under ${FEEDBACK_MAX_CHARS} characters.`;
  return null;
}
