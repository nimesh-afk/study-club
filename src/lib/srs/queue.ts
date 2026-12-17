// What comes next in the daily review (CLAUDE.md 1: plain TypeScript, no AI).
// Pure functions, no I/O.
import { DAILY_CARD_LIMIT, DAILY_NEW_LIMIT, TIME_ZONE } from "./config.ts";

export const STATE_NEW = 0;

export type QueueCard = {
  id: string;
  objective_id: string;
  state: number; // 0 new, 1 learning, 2 review, 3 relearning
  due: string;
};

export type TodaySoFar = {
  // Different cards already reviewed today.
  cardIds: Set<string>;
  // Of those, how many were new when first seen today.
  newCount: number;
};

export type Limits = { daily: number; newPerDay: number };
export const DEFAULT_LIMITS: Limits = { daily: DAILY_CARD_LIMIT, newPerDay: DAILY_NEW_LIMIT };

// Today's queue, in order:
//   1. cards already started today that are due again (e.g. after "Again"),
//      so the student finishes them; they don't count against the limit twice;
//   2. due review cards, most overdue first;
//   3. new cards, taking turns between topics (interleaving),
// within the daily limits.
export function buildQueue(
  cards: QueueCard[],
  today: TodaySoFar,
  now: Date,
  limits: Limits = DEFAULT_LIMITS,
): QueueCard[] {
  const isDue = (c: QueueCard) => new Date(c.due).getTime() <= now.getTime();
  const byDue = (a: QueueCard, b: QueueCard) => new Date(a.due).getTime() - new Date(b.due).getTime();

  const repeats = cards.filter((c) => today.cardIds.has(c.id) && isDue(c)).sort(byDue);

  let room = Math.max(0, limits.daily - today.cardIds.size);
  const reviews = cards
    .filter((c) => !today.cardIds.has(c.id) && c.state !== STATE_NEW && isDue(c))
    .sort(byDue)
    .slice(0, room);
  room -= reviews.length;

  const newRoom = Math.min(room, Math.max(0, limits.newPerDay - today.newCount));
  const fresh = interleaveByTopic(
    cards.filter((c) => !today.cardIds.has(c.id) && c.state === STATE_NEW && isDue(c)).sort(byDue),
  ).slice(0, newRoom);

  return [...repeats, ...reviews, ...fresh];
}

// Takes one card from each topic in turn, keeping each topic's own order.
export function interleaveByTopic(cards: QueueCard[]): QueueCard[] {
  const groups = new Map<string, QueueCard[]>();
  for (const card of cards) {
    const list = groups.get(card.objective_id) ?? [];
    list.push(card);
    groups.set(card.objective_id, list);
  }
  const lists = [...groups.values()];
  const out: QueueCard[] = [];
  for (let i = 0; out.length < cards.length; i++) {
    for (const list of lists) if (i < list.length) out.push(list[i]);
  }
  return out;
}

// What a review log says about the card it was for.
export type TodayLog = { card_id: string; state: number; reviewed_at: string };

// Works out "today so far" from logs (any order; older logs are ignored).
export function todaySoFar(logs: TodayLog[], dayStart: Date): TodaySoFar {
  const todays = logs
    .filter((l) => new Date(l.reviewed_at).getTime() >= dayStart.getTime())
    .sort((a, b) => new Date(a.reviewed_at).getTime() - new Date(b.reviewed_at).getTime());
  const cardIds = new Set<string>();
  let newCount = 0;
  for (const log of todays) {
    if (cardIds.has(log.card_id)) continue;
    cardIds.add(log.card_id);
    // The log keeps the card's state before the review: 0 means it was new.
    if (log.state === STATE_NEW) newCount++;
  }
  return { cardIds, newCount };
}

export type DailyQueue = {
  cards: QueueCard[];
  doneToday: number;
  // When the next card that isn't due yet comes back today (e.g. after "Again").
  nextLaterToday: string | null;
};

// One daily queue for each subject the student has cards in. Each subject is
// its own review, with its own daily limits.
export function queuesBySubject(
  cards: (QueueCard & { subject_id: string })[],
  logs: TodayLog[],
  now: Date,
  limits: Limits = DEFAULT_LIMITS,
): Map<string, DailyQueue> {
  const dayStart = startOfDay(now);
  const dayEnd = dayStart.getTime() + 24 * 60 * 60 * 1000;
  const queues = new Map<string, DailyQueue>();
  for (const subjectId of new Set(cards.map((c) => c.subject_id))) {
    const mine = cards.filter((c) => c.subject_id === subjectId);
    const ids = new Set(mine.map((c) => c.id));
    const today = todaySoFar(logs.filter((l) => ids.has(l.card_id)), dayStart);
    const later = mine
      .filter((c) => today.cardIds.has(c.id))
      .map((c) => new Date(c.due).getTime())
      .filter((t) => t > now.getTime() && t < dayEnd)
      .sort((a, b) => a - b)[0];
    queues.set(subjectId, {
      cards: buildQueue(mine, today, now, limits),
      doneToday: today.cardIds.size,
      nextLaterToday: later ? new Date(later).toISOString() : null,
    });
  }
  return queues;
}

// Midnight at the start of `now`'s day in the club's time zone, as a Date.
export function startOfDay(now: Date, timeZone: string = TIME_ZONE): Date {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  // Time already gone today in that zone, taken off `now`.
  const msIntoDay = ((get("hour") * 60 + get("minute")) * 60 + get("second")) * 1000 + now.getMilliseconds();
  return new Date(now.getTime() - msIntoDay);
}
