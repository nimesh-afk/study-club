// What comes next in the daily review (CLAUDE.md 1: plain TypeScript, no AI).
// Pure functions, no I/O.
import { SESSION_SIZE, TIME_ZONE } from "./config.ts";

export const STATE_NEW = 0;

export type QueueCard = {
  id: string;
  objective_id: string;
  state: number; // 0 new, 1 learning, 2 review, 3 relearning
  due: string;
};

// Everything ready to review now, in order:
//   1. cards already answered today that are due again (e.g. after "Again");
//   2. due review cards, most overdue first;
//   3. new cards, taking turns between topics (interleaving), starting with the
//      topic the student has gone longest without today. The queue is built again
//      after every answer, so without this the same topic would always go first.
export function buildQueue(
  cards: QueueCard[],
  answeredToday: Set<string>,
  now: Date,
  topicLastSeen: Map<string, number> = new Map(),
): QueueCard[] {
  const byDue = (a: QueueCard, b: QueueCard) => new Date(a.due).getTime() - new Date(b.due).getTime();
  const due = cards.filter((c) => new Date(c.due).getTime() <= now.getTime()).sort(byDue);
  const rest = due.filter((c) => !answeredToday.has(c.id));
  return [
    ...due.filter((c) => answeredToday.has(c.id)),
    ...rest.filter((c) => c.state !== STATE_NEW),
    ...interleaveByTopic(rest.filter((c) => c.state === STATE_NEW), topicLastSeen),
  ];
}

// Where the student is in their sessions of SESSION_SIZE questions. Sessions
// are counted from the answers given today, so a student who stops halfway
// carries on with the same session. At the end of one, the next only starts
// when they ask for it: `startedAfter` is the number of answers they had then.
export function reviewSession(
  answersToday: number,
  ready: number,
  startedAfter: number | null = null,
): { left: number; finished: boolean } {
  const into = answersToday % SESSION_SIZE;
  const finished = answersToday > 0 && into === 0 && startedAfter !== answersToday;
  return { left: finished ? 0 : Math.min(SESSION_SIZE - into, ready), finished };
}

// Takes one card from each topic in turn, keeping each topic's own order.
// `lastSeen` (topic id -> time) puts topics not seen today first, then the longest ago.
export function interleaveByTopic(cards: QueueCard[], lastSeen: Map<string, number> = new Map()): QueueCard[] {
  const groups = new Map<string, QueueCard[]>();
  for (const card of cards) {
    const list = groups.get(card.objective_id) ?? [];
    list.push(card);
    groups.set(card.objective_id, list);
  }
  const lists = [...groups]
    .sort(([a], [b]) => (lastSeen.get(a) ?? 0) - (lastSeen.get(b) ?? 0))
    .map(([, list]) => list);
  const out: QueueCard[] = [];
  for (let i = 0; out.length < cards.length; i++) {
    for (const list of lists) if (i < list.length) out.push(list[i]);
  }
  return out;
}

// `state` is the card's state before that review (0 = it was new).
export type TodayLog = { card_id: string; reviewed_at: string; state: number };

export type DailyQueue = {
  // Everything ready now (not only this session's questions).
  cards: QueueCard[];
  // Questions answered today; a question answered twice counts twice.
  answersToday: number;
  // Cards reviewed at least once, and how many of those were first reviewed today.
  started: number;
  newToday: number;
  // When the next card that isn't due yet comes back today (e.g. after "Again").
  nextLaterToday: string | null;
};

// One queue for each subject the student has cards in: each subject is its own review.
export function queuesBySubject(
  cards: (QueueCard & { subject_id: string })[],
  logs: TodayLog[],
  now: Date,
): Map<string, DailyQueue> {
  const dayStart = startOfDay(now);
  const dayEnd = dayStart.getTime() + 24 * 60 * 60 * 1000;
  const queues = new Map<string, DailyQueue>();
  for (const subjectId of new Set(cards.map((c) => c.subject_id))) {
    const mine = cards.filter((c) => c.subject_id === subjectId);
    const ids = new Set(mine.map((c) => c.id));
    const today = logs.filter((l) => ids.has(l.card_id) && new Date(l.reviewed_at).getTime() >= dayStart.getTime());
    const answered = new Set(today.map((l) => l.card_id));
    const topicOf = new Map(mine.map((c) => [c.id, c.objective_id]));
    const topicLastSeen = new Map<string, number>();
    for (const l of today) {
      const topic = topicOf.get(l.card_id)!;
      topicLastSeen.set(topic, Math.max(topicLastSeen.get(topic) ?? 0, new Date(l.reviewed_at).getTime()));
    }
    const later = mine
      .filter((c) => answered.has(c.id))
      .map((c) => new Date(c.due).getTime())
      .filter((t) => t > now.getTime() && t < dayEnd)
      .sort((a, b) => a - b)[0];
    queues.set(subjectId, {
      cards: buildQueue(mine, answered, now, topicLastSeen),
      answersToday: today.length,
      started: mine.filter((c) => c.state !== STATE_NEW).length,
      newToday: today.filter((l) => l.state === STATE_NEW).length,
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
