// Unit tests for the daily review rules. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQueue, interleaveByTopic, queuesBySubject, startOfDay, todaySoFar, type QueueCard } from "./queue.ts";
import { applyRating, newCardSchedule, ratingForResult } from "./scheduler.ts";
import { isTopicSecure, nextDeckStage } from "./secure.ts";

const NOW = new Date("2027-03-10T02:00:00Z"); // 1 pm in Melbourne
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000).toISOString();
const daysFromNow = (d: number) => new Date(NOW.getTime() + d * 86_400_000).toISOString();

function card(id: string, topic: string, state: number, due: string): QueueCard {
  return { id, objective_id: topic, state, due };
}
const nothingToday = { cardIds: new Set<string>(), newCount: 0 };

test("due reviews come first, most overdue first, then new cards", () => {
  const q = buildQueue(
    [
      card("n1", "A", 0, minutesAgo(5)),
      card("r1", "A", 2, minutesAgo(60)),
      card("r2", "B", 2, minutesAgo(600)),
      card("later", "B", 2, daysFromNow(3)),
    ],
    nothingToday,
    NOW,
  );
  assert.deepEqual(q.map((c) => c.id), ["r2", "r1", "n1"]);
});

test("cards that aren't due yet are left out", () => {
  const q = buildQueue([card("x", "A", 2, daysFromNow(1)), card("y", "A", 0, daysFromNow(1))], nothingToday, NOW);
  assert.equal(q.length, 0);
});

test("daily limit and new-card limit are respected", () => {
  const cards: QueueCard[] = [];
  for (let i = 0; i < 25; i++) cards.push(card(`r${i}`, "A", 2, minutesAgo(100 + i)));
  for (let i = 0; i < 20; i++) cards.push(card(`n${i}`, "B", 0, minutesAgo(10)));
  const q = buildQueue(cards, nothingToday, NOW, { daily: 30, newPerDay: 10 });
  assert.equal(q.filter((c) => c.state === 2).length, 25);
  assert.equal(q.filter((c) => c.state === 0).length, 5);
  assert.equal(q.length, 30);

  const fewReviews = buildQueue(cards.slice(20), nothingToday, NOW, { daily: 30, newPerDay: 10 });
  assert.equal(fewReviews.filter((c) => c.state === 0).length, 10);
});

test("cards already reviewed today count against the limits", () => {
  const cards = [card("n1", "A", 0, minutesAgo(5)), card("n2", "A", 0, minutesAgo(5)), card("r1", "A", 2, minutesAgo(5))];
  const today = { cardIds: new Set(["done1", "done2"]), newCount: 1 };
  const q = buildQueue(cards, today, NOW, { daily: 3, newPerDay: 2 });
  assert.deepEqual(q.map((c) => c.id), ["r1"]);
});

test("a card marked Again today comes back first when due, without using more of the limit", () => {
  const cards = [card("again", "A", 1, minutesAgo(1)), card("r1", "A", 2, minutesAgo(50))];
  const today = { cardIds: new Set(["again"]), newCount: 1 };
  const q = buildQueue(cards, today, NOW, { daily: 2, newPerDay: 1 });
  assert.deepEqual(q.map((c) => c.id), ["again", "r1"]);
});

test("new cards take turns between topics", () => {
  const mixed = interleaveByTopic([
    card("a1", "A", 0, NOW.toISOString()),
    card("a2", "A", 0, NOW.toISOString()),
    card("a3", "A", 0, NOW.toISOString()),
    card("b1", "B", 0, NOW.toISOString()),
    card("c1", "C", 0, NOW.toISOString()),
  ]);
  assert.deepEqual(mixed.map((c) => c.id), ["a1", "b1", "c1", "a2", "a3"]);
});

test("today so far counts each card once and new cards by their state before review", () => {
  const dayStart = startOfDay(NOW);
  const t = todaySoFar(
    [
      { card_id: "x", state: 0, reviewed_at: minutesAgo(30) },
      { card_id: "x", state: 1, reviewed_at: minutesAgo(20) },
      { card_id: "y", state: 2, reviewed_at: minutesAgo(10) },
      { card_id: "old", state: 0, reviewed_at: new Date(dayStart.getTime() - 1000).toISOString() },
    ],
    dayStart,
  );
  assert.deepEqual([...t.cardIds].sort(), ["x", "y"]);
  assert.equal(t.newCount, 1);
});

test("the day starts at midnight in Melbourne", () => {
  // 1 pm AEDT on 10 March 2027 (UTC+11) → midnight AEDT = 13:00 UTC on 9 March.
  assert.equal(startOfDay(NOW).toISOString(), "2027-03-09T13:00:00.000Z");
  // Winter (AEST, UTC+10): 9 am on 1 July 2027 = 23:00 UTC 30 June.
  assert.equal(startOfDay(new Date("2027-06-30T23:00:00Z")).toISOString(), "2027-06-30T14:00:00.000Z");
});

test("a right answer pushes the card further out than a wrong one", () => {
  const fresh = newCardSchedule(NOW);
  assert.equal(fresh.state, 0);
  const good = applyRating(fresh, ratingForResult(true), NOW);
  const again = applyRating(fresh, ratingForResult(false), NOW);
  assert.ok(new Date(good.card.due) > new Date(again.card.due));
  assert.equal(good.log.state, 0, "the log keeps the state before the review");
  assert.equal(good.card.reps, 1);
});

test("repeated good answers grow the interval", () => {
  let row = newCardSchedule(NOW);
  let when = NOW;
  let lastDays = 0;
  for (let i = 0; i < 6; i++) {
    row = applyRating(row, "good", when).card;
    when = new Date(row.due);
    if (i >= 2) assert.ok(row.scheduled_days >= lastDays);
    lastDays = row.scheduled_days;
  }
  assert.ok(lastDays >= 21, `expected weeks after six good reviews, got ${lastDays} days`);
});

test("a lapse brings a long-interval card back soon", () => {
  let row = newCardSchedule(NOW);
  let when = NOW;
  for (let i = 0; i < 5; i++) {
    row = applyRating(row, "good", when).card;
    when = new Date(row.due);
  }
  const lapsed = applyRating(row, "again", when).card;
  assert.equal(lapsed.lapses, 1);
  assert.ok(new Date(lapsed.due).getTime() - when.getTime() < 86_400_000);
});

test("Secure needs 80% of a topic's cards 21+ days out", () => {
  assert.equal(isTopicSecure([]), false);
  const far = { scheduled_days: 30 };
  const near = { scheduled_days: 3 };
  assert.equal(isTopicSecure([far, far, far, far, near]), true);
  assert.equal(isTopicSecure([far, far, far, near, near]), false);
});

test("topic stage moves between practising and secure, and leaves other stages alone", () => {
  const far = { scheduled_days: 40 };
  const near = { scheduled_days: 1 };
  assert.equal(nextDeckStage("checkpoint_passed", [near]), "practising");
  assert.equal(nextDeckStage("practising", [far]), "secure");
  assert.equal(nextDeckStage("secure", [near, near]), "practising");
  assert.equal(nextDeckStage("secure", [far]), null);
  assert.equal(nextDeckStage("locked", [far]), null);
  assert.equal(nextDeckStage("explained", [near]), null);
});

test("review activity counts cards today and active days this week", async () => {
  const { reviewActivity } = await import("./activity.ts");
  const a = reviewActivity(
    [
      { card_id: "a", reviewed_at: minutesAgo(10) },
      { card_id: "a", reviewed_at: minutesAgo(5) },
      { card_id: "b", reviewed_at: new Date(NOW.getTime() - 2 * 86_400_000).toISOString() },
      { card_id: "c", reviewed_at: new Date(NOW.getTime() - 10 * 86_400_000).toISOString() },
    ],
    NOW,
  );
  assert.deepEqual(a, { today: 1, daysThisWeek: 2, cardsThisWeek: 2 });
});

test("each subject has its own queue and its own daily limits", () => {
  const inSubject = (subject_id: string, c: QueueCard) => ({ ...c, subject_id });
  const cards = [
    inSubject("chem", card("c1", "A", 0, daysFromNow(-1))),
    inSubject("chem", card("c2", "A", 0, daysFromNow(-1))),
    inSubject("maths", card("m1", "B", 0, daysFromNow(-1))),
    inSubject("maths", card("m2", "B", 0, daysFromNow(-1))),
  ];
  // c1 was new and has been done today: chemistry is at its limit of 1, maths isn't.
  const logs = [{ card_id: "c1", state: 0, reviewed_at: NOW.toISOString() }];
  cards[0].due = new Date(NOW.getTime() + 10 * 60 * 1000).toISOString();
  const queues = queuesBySubject(cards, logs, NOW, { daily: 1, newPerDay: 1 });
  assert.deepEqual(queues.get("chem")?.cards, []);
  assert.equal(queues.get("chem")?.doneToday, 1);
  assert.equal(queues.get("chem")?.nextLaterToday, cards[0].due);
  assert.equal(queues.get("maths")?.cards.length, 1);
  assert.equal(queues.get("maths")?.doneToday, 0);
});
