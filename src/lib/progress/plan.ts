// The year plan: are the student's topics on time, and what should they do today?
// Guidance only: it never limits or changes the daily review. Pure functions, no I/O.
import { TIME_ZONE } from "../srs/config.ts";

export const PLAN = {
  start: "2027-01-01",
  // Every topic's checkpoint passed, and every question tried once, by this day.
  topicsBy: "2027-07-30",
  // From then until this day it's only review.
  finish: "2027-10-30",
  studyDaysPerWeek: 5,
  // A student who is far behind is never asked for more new questions than this in a day.
  mostNewPerDay: 20,
};

// The date in Melbourne at that moment, like "2027-03-10".
const MELBOURNE = new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });
export function melbourneDate(at: Date): string {
  return MELBOURNE.format(at);
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

const dayMonth = (date: string) =>
  new Date(date).toLocaleDateString("en-AU", { timeZone: "UTC", day: "numeric", month: "long" });

const topicCount = (n: number) => `${n} topic${n === 1 ? "" : "s"}`;

// One line on how a subject's topics are going against the plan. Null once the plan is over.
export function topicPace(done: number, total: number, now: Date): { text: string; behind: boolean } | null {
  const today = melbourneDate(now);
  if (total === 0 || today > PLAN.finish) return null;
  if (done >= total) return { text: `All topics done. Keep reviewing until ${dayMonth(PLAN.finish)}`, behind: false };
  const planDays = daysBetween(PLAN.start, PLAN.topicsBy) + 1;
  if (today < PLAN.start) {
    const every = Math.floor(planDays / total);
    return { text: `Starts ${dayMonth(PLAN.start)}: a new topic about every ${every} days`, behind: false };
  }
  const expected = Math.min(total, Math.floor((total * daysBetween(PLAN.start, today)) / planDays));
  const behind = expected - done;
  return behind > 0
    ? { text: `${topicCount(behind)} behind the plan (all topics by ${dayMonth(PLAN.topicsBy)})`, behind: true }
    : { text: `On track for all topics by ${dayMonth(PLAN.topicsBy)}`, behind: false };
}

export type TodayCounts = {
  questions: number; // every question in the subject a student can be shown
  started: number; // how many of them this student has reviewed at least once
  newToday: number; // how many of those were first reviewed today
  newReady: number; // new questions waiting in the deck
  dueReady: number; // reviews waiting
};

// What is left to do today in one subject. Null outside the plan's dates.
// `moreAfterQuiz`: the deck has too few new questions, so the next topic's quiz is needed.
export function todayTarget(c: TodayCounts, now: Date): { newLeft: number; reviewLeft: number; moreAfterQuiz: boolean } | null {
  const today = melbourneDate(now);
  if (today < PLAN.start || today > PLAN.finish) return null;
  // Worked out from the start of the day, so it doesn't move as the student answers.
  const toTry = Math.max(0, c.questions - (c.started - c.newToday));
  const daysLeft = daysBetween(today, PLAN.topicsBy) + 1;
  const studyDays = Math.max(1, Math.ceil((daysLeft * PLAN.studyDaysPerWeek) / 7));
  const target = Math.min(PLAN.mostNewPerDay, Math.ceil(toTry / studyDays));
  const wanted = Math.max(0, target - c.newToday);
  return { newLeft: Math.min(wanted, c.newReady), reviewLeft: c.dueReady, moreAfterQuiz: wanted > c.newReady };
}
