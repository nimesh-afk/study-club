// Suggestions about the app itself: the rules shared by the Feedback button, the
// admin's board and the server actions. Pure functions, no I/O.
import type { Role } from "./auth";

export const FEEDBACK_MAX_CHARS = 1500;
export const REPLY_MAX_CHARS = 1000;
// Enough for anyone with a lot of ideas; stops a stuck or misused form.
export const FEEDBACK_PER_DAY = 20;
// How long an update is pointed out on the sender's home page.
export const ANSWER_NEWS_DAYS = 7;

export const WHOLE_APP = "The whole app";

// The part of the app a page belongs to, in words.
export function areaFromPath(role: Role, path: string): string {
  if (role === "student") {
    if (path.endsWith("/checkpoint")) return "Quiz";
    if (path.endsWith("/explain")) return "Teach this topic";
    if (path.startsWith("/student/review")) return "Daily review";
    if (path.startsWith("/student/topics/")) return "Topic page";
    if (path === "/student") return "Home page";
  }
  if (role === "parent" && path.startsWith("/parent")) return "Parent page";
  if (role === "mentor" || role === "admin") {
    if (path === "/mentor") return "Mentor home";
    if (path.startsWith("/mentor/people")) return "People";
    if (/^\/mentor\/(objectives|questions|sources|flags)/.test(path)) return "Topics and questions";
    if (/^\/mentor\/(students|ranking)/.test(path)) return "Students and ranking";
    if (/^\/mentor\/(notes|explanations)/.test(path)) return "Notes and explanations";
  }
  return path.includes("/feedback") ? "Feedback" : WHOLE_APP;
}

export const STATUSES = ["new", "planned", "doing", "done", "not_now"] as const;
export type FeedbackStatus = (typeof STATUSES)[number];
// What the sender sees.
export const STATUS_LABEL: Record<FeedbackStatus, string> = {
  new: "Sent",
  planned: "Planned",
  doing: "Being worked on",
  done: "Done",
  not_now: "Not for now",
};
// The admin's board.
export const COLUMN_LABEL: Record<FeedbackStatus, string> = { ...STATUS_LABEL, new: "New", doing: "Doing" };
export const STATUS_STYLE: Record<FeedbackStatus, string> = {
  new: "bg-zinc-100 text-zinc-700",
  planned: "bg-amber-100 text-amber-900",
  doing: "bg-blue-100 text-blue-900",
  done: "bg-green-100 text-green-900",
  not_now: "bg-zinc-100 text-zinc-700",
};
export const isStatus = (value: unknown): value is FeedbackStatus => (STATUSES as readonly unknown[]).includes(value);

// Where someone pointed: what it's called, where on their screen (0 to 1), and the screen's size.
export type Spot = { label: string; x: number; y: number; width: number; height: number };
const LABEL_MAX = 120;

// Checks a spot sent by the browser. Null if there isn't one or it makes no sense.
export function readSpot(value: unknown): Spot | null {
  if (typeof value !== "object" || value === null) return null;
  const { label, x, y, width, height } = value as Record<string, unknown>;
  if (typeof label !== "string" || !label.trim()) return null;
  const share = (n: unknown): n is number => typeof n === "number" && n >= 0 && n <= 1;
  const size = (n: unknown): n is number => typeof n === "number" && n >= 1 && n <= 10_000;
  if (!share(x) || !share(y) || !size(width) || !size(height)) return null;
  const round = (n: number) => Math.round(n * 1000) / 1000;
  return {
    label: label.trim().slice(0, LABEL_MAX),
    x: round(x),
    y: round(y),
    width: Math.round(width),
    height: Math.round(height),
  };
}

// The page's path, without anything after "?" or "#". Null if it isn't one of ours.
export function readPage(value: unknown): string | null {
  if (typeof value !== "string" || !/^\/(?!\/)/.test(value)) return null;
  const path = value.split(/[?#]/)[0];
  return path.length <= 200 ? path : null;
}

// The topic in a path like /student/topics/<id>/checkpoint.
export const topicIdIn = (page: string | null): string | null =>
  /\/topics\/([0-9a-f-]{36})(?:\/|$)/i.exec(page ?? "")?.[1] ?? null;

// "iPhone, Safari": enough to find a fault, and nothing that singles a person out.
// `touch`: iPads say they are Macs, but a Mac has no touch screen.
export function deviceName(userAgent: string, touch: boolean): string {
  const ua = userAgent;
  const device = /iPhone/.test(ua)
    ? "iPhone"
    : /iPad/.test(ua) || (/Macintosh/.test(ua) && touch)
      ? "iPad"
      : /Android/.test(ua)
        ? "Android"
        : /Macintosh/.test(ua)
          ? "Mac"
          : /Windows/.test(ua)
            ? "Windows"
            : /CrOS/.test(ua)
              ? "Chromebook"
              : "Other device";
  const browser = /Edg|EdgiOS/.test(ua)
    ? "Edge"
    : /Firefox|FxiOS/.test(ua)
      ? "Firefox"
      : /Chrome|CriOS/.test(ua)
        ? "Chrome"
        : /Safari/.test(ua)
          ? "Safari"
          : "other browser";
  return `${device}, ${browser}`;
}

// What's wrong with a suggestion, in words for the sender. Null if it can be sent.
export function feedbackProblem(body: string): string | null {
  if (body.length === 0) return "Please write your suggestion first.";
  if (body.length > FEEDBACK_MAX_CHARS) return `Please keep it under ${FEEDBACK_MAX_CHARS} characters.`;
  return null;
}
