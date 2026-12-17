// Unit tests for the daily review rules. Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildQueue, interleaveByTopic, queuesBySubject, reviewSession, startOfDay, type QueueCard } from "./queue.ts";
import { applyRating, newCardSchedule, ratingForResult } from "./scheduler.ts";
import { isTopicSecure, nextDeckStage } from "./secure.ts";

const NOW = new Date("2027-03-10T02:00:00Z"); // 1 pm in Melbourne
const minutesAgo = (m: number) => new Date(NOW.getTime() - m * 60_000).toISOString();
const daysFromNow = (d: number) => new Date(NOW.getTime() + d * 86_400_000).toISOString();

function card(id: string, topic: string, state: number, due: string): QueueCard {
  return { id, objective_id: topic, state, due };
}
const nothingToday = new Set<string>();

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

test("new cards keep changing topic as the student answers them", () => {
  // Like the review page: take the first card, answer it, build the queue again.
  let cards = ["a1", "a2", "a3", "b1", "b2", "c1"].map((id) => ({
    ...card(id, id[0], 0, minutesAgo(60)),
    subject_id: "chem",
  }));
  const logs: { card_id: string; reviewed_at: string; state: number }[] = [];
  const shown: string[] = [];
  for (let i = 0; i < 6; i++) {
    const at = new Date(NOW.getTime() + i * 60_000);
    const next = queuesBySubject(cards, logs, at).get("chem")!.cards[0];
    shown.push(next.id);
    logs.push({ card_id: next.id, reviewed_at: at.toISOString(), state: 0 });
    cards = cards.map((c) => (c.id === next.id ? { ...c, state: 2, due: daysFromNow(3) } : c));
  }
  assert.deepEqual(shown, ["a1", "b1", "c1", "a2", "b2", "a3"]);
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

test("a right answer always waits at least a day, even the first time", () => {
  for (const rating of ["good", "easy", "hard"] as const) {
    const row = applyRating(newCardSchedule(NOW), rating, NOW).card;
    assert.ok(new Date(row.due).getTime() - NOW.getTime() >= 86_400_000, rating);
  }
});

test("a missed card comes back after 10 minutes, then waits a day once it's right", () => {
  const missed = applyRating(newCardSchedule(NOW), "again", NOW).card;
  assert.equal(new Date(missed.due).getTime() - NOW.getTime(), 10 * 60_000);
  const later = new Date(missed.due);
  const right = applyRating(missed, "good", later).card;
  assert.ok(new Date(right.due).getTime() - later.getTime() >= 86_400_000);
});

test("Hard never goes round in circles: it comes back tomorrow, then the gap grows", () => {
  for (const first of ["hard", "again"] as const) {
    let row = applyRating(newCardSchedule(NOW), first, NOW).card;
    let when = new Date(row.due);
    const gaps: number[] = [];
    for (let i = 0; i < 6; i++) {
      row = applyRating(row, "hard", when).card;
      gaps.push((new Date(row.due).getTime() - when.getTime()) / 86_400_000);
      when = new Date(row.due);
    }
    assert.ok(gaps.every((g) => g >= 1), `${first}: ${gaps}`);
    assert.ok(gaps[5] > gaps[0], `${first}: ${gaps}`);
  }
});

test("cards saved halfway through the old two short steps carry on normally", () => {
  const old = { ...applyRating(newCardSchedule(NOW), "again", NOW).card, learning_steps: 1 };
  for (const rating of ["good", "hard"] as const) {
    const row = applyRating(old, rating, new Date(old.due)).card;
    assert.equal(row.state, 2, rating);
    assert.ok(row.scheduled_days >= 1, rating);
  }
});

const far = { scheduled_days: 30, due: daysFromNow(20) };
const near = { scheduled_days: 3, due: daysFromNow(2) };

test("Secure needs 80% of a topic's cards 21+ days out", () => {
  assert.equal(isTopicSecure([], NOW), false);
  assert.equal(isTopicSecure([far, far, far, far, near], NOW), true);
  assert.equal(isTopicSecure([far, far, far, near, near], NOW), false);
});

test("Secure fades when cards are left more than two weeks overdue", () => {
  assert.equal(isTopicSecure([{ ...far, due: daysFromNow(-13) }], NOW), true);
  assert.equal(isTopicSecure([{ ...far, due: daysFromNow(-15) }], NOW), false);
  assert.equal(nextDeckStage("secure", [{ ...far, due: daysFromNow(-15) }], NOW), "practising");
});

test("topic stage moves between practising and secure, and leaves other stages alone", () => {
  assert.equal(nextDeckStage("checkpoint_passed", [near], NOW), "practising");
  assert.equal(nextDeckStage("checkpoint_passed", [], NOW), "practising");
  assert.equal(nextDeckStage("practising", [far], NOW), "secure");
  assert.equal(nextDeckStage("secure", [near, near], NOW), "practising");
  assert.equal(nextDeckStage("secure", [far], NOW), null);
  assert.equal(nextDeckStage("locked", [far], NOW), null);
  assert.equal(nextDeckStage("explained", [near], NOW), null);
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

test("a card answered today that is due again comes first", () => {
  const cards = [card("old", "A", 2, daysFromNow(-5)), card("again", "A", 1, daysFromNow(-0.001))];
  assert.deepEqual(buildQueue(cards, new Set(["again"]), NOW).map((c) => c.id), ["again", "old"]);
});

test("each subject has its own queue and its own count", () => {
  const inSubject = (subject_id: string, c: QueueCard) => ({ ...c, subject_id });
  const soon = new Date(NOW.getTime() + 10 * 60 * 1000).toISOString();
  const cards = [
    inSubject("chem", { ...card("c1", "A", 1, daysFromNow(-1)), due: soon }),
    inSubject("maths", card("m1", "B", 0, daysFromNow(-1))),
  ];
  const at = (d: number) => daysFromNow(d);
  const logs = [
    { card_id: "c1", reviewed_at: NOW.toISOString(), state: 0 },
    { card_id: "c1", reviewed_at: NOW.toISOString(), state: 1 },
    { card_id: "c1", reviewed_at: at(-2), state: 0 },
  ];
  const queues = queuesBySubject(cards, logs, NOW);
  assert.deepEqual(queues.get("chem"), { cards: [], answersToday: 2, started: 1, newToday: 1, nextLaterToday: soon });
  assert.equal(queues.get("maths")?.cards.length, 1);
  assert.equal(queues.get("maths")?.answersToday, 0);
});

test("sessions are 10 questions, and the next one waits until it's asked for", () => {
  assert.deepEqual(reviewSession(0, 50), { left: 10, finished: false });
  assert.deepEqual(reviewSession(6, 50), { left: 4, finished: false });
  assert.deepEqual(reviewSession(6, 2), { left: 2, finished: false });
  assert.deepEqual(reviewSession(10, 50), { left: 0, finished: true });
  assert.deepEqual(reviewSession(10, 50, 0), { left: 0, finished: true });
  assert.deepEqual(reviewSession(10, 50, 10), { left: 10, finished: false });
  assert.deepEqual(reviewSession(11, 50, 10), { left: 9, finished: false });
  assert.deepEqual(reviewSession(20, 50, 10), { left: 0, finished: true });
});
