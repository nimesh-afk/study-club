// A short summary of a student's daily review activity, for parents and
// mentors (CLAUDE.md 6.2: activity, not answers). Pure function.
import { startOfDay } from "./queue.ts";

export type ActivityLog = { card_id: string; reviewed_at: string };

export function reviewActivity(logs: ActivityLog[], now: Date): { today: number; daysThisWeek: number; cardsThisWeek: number } {
  const today = startOfDay(now).getTime();
  const weekStart = today - 6 * 24 * 60 * 60 * 1000;
  const todayCards = new Set<string>();
  const weekCards = new Set<string>();
  const days = new Set<number>();
  for (const log of logs) {
    const t = new Date(log.reviewed_at).getTime();
    if (t < weekStart) continue;
    weekCards.add(log.card_id);
    days.add(startOfDay(new Date(t)).getTime());
    if (t >= today) todayCards.add(log.card_id);
  }
  return { today: todayCards.size, daysThisWeek: days.size, cardsThisWeek: weekCards.size };
}

// Logs from this time on are enough for reviewActivity (a week, plus a day spare).
export function activitySince(now: Date = new Date()): string {
  return new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000).toISOString();
}

export function activityText(a: ReturnType<typeof reviewActivity>): string {
  return `Daily review: ${a.today} card${a.today === 1 ? "" : "s"} today · ${a.cardsThisWeek} cards on ${a.daysThisWeek} of the last 7 days`;
}
