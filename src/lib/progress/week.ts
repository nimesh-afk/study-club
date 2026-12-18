// Study days: which days this week a student studied, against the year plan's
// goal (5 days a week in each subject). A weekly goal, not a daily streak: a day off never
// "breaks" anything. Pure functions, no I/O. Weeks run Monday to Sunday, Melbourne time.
import { PLAN, melbourneDate } from "./plan.ts";

const DAY_MS = 86_400_000;
const NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * DAY_MS).toISOString().slice(0, 10);

// The Monday of the week a date like "2027-03-10" is in.
function mondayOf(date: string): string {
  return addDays(date, -((new Date(date).getUTCDay() + 6) % 7));
}

export type WeekDay = { name: string; studied: boolean; isToday: boolean };
export type StudyWeek = {
  days: WeekDay[]; // always Monday to Sunday
  studied: number;
  goal: number;
  // Weeks in a row that met the goal. This week counts as soon as it does, and
  // doesn't end the run while it's still going.
  weeksInARow: number;
};

// `times`: when the student answered something (daily review or a quiz), in any order.
export function studyWeek(times: string[], now: Date): StudyWeek {
  const today = melbourneDate(now);
  const monday = mondayOf(today);
  const dates = new Set(times.map((t) => melbourneDate(new Date(t))));
  const studiedIn = (start: string) => NAMES.filter((_, i) => dates.has(addDays(start, i))).length;

  const goal = PLAN.studyDaysPerWeek;
  const studied = studiedIn(monday);
  let weeksInARow = studied >= goal ? 1 : 0;
  for (let week = addDays(monday, -7); studiedIn(week) >= goal; week = addDays(week, -7)) weeksInARow++;

  return {
    days: NAMES.map((name, i) => {
      const date = addDays(monday, i);
      return { name, studied: dates.has(date), isToday: date === today };
    }),
    studied,
    goal,
    weeksInARow,
  };
}

// Something a student did on a topic, and when.
export type Studied = { topicId: string; at: string };

// The study week in one subject: only what was done on that subject's topics counts.
export function subjectWeek(studied: Studied[], subjectTopics: { id: string }[], now: Date): StudyWeek {
  const ids = new Set(subjectTopics.map((t) => t.id));
  return studyWeek(studied.filter((s) => ids.has(s.topicId)).map((s) => s.at), now);
}

// All subjects together, each with its own goal. Extra days in one subject don't
// make up for another, so the total only reaches the goal when every subject has.
export function weekTotal(weeks: StudyWeek[]): { studied: number; goal: number } {
  return {
    studied: weeks.reduce((sum, w) => sum + Math.min(w.studied, w.goal), 0),
    goal: weeks.reduce((sum, w) => sum + w.goal, 0),
  };
}

export function isThisWeek(time: string, now: Date): boolean {
  return melbourneDate(new Date(time)) >= mondayOf(melbourneDate(now));
}

// How many of these times fall in this week, and in the week before.
export function countByWeek(times: string[], now: Date): { thisWeek: number; lastWeek: number } {
  const monday = mondayOf(melbourneDate(now));
  const lastMonday = addDays(monday, -7);
  const dates = times.map((t) => melbourneDate(new Date(t)));
  return {
    thisWeek: dates.filter((d) => d >= monday).length,
    lastWeek: dates.filter((d) => d >= lastMonday && d < monday).length,
  };
}
