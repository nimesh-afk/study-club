// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { estimateLevel, firstTries, rankStudents, rate, startRating, type RatedAnswer, type RatedQuestion } from "./ratings.ts";

const question = (id: string, extra: Partial<RatedQuestion> = {}): RatedQuestion => ({
  id, kind: "short", marks: 2, markingPoints: 2, length: 200, numberOptions: false, fromExam: false, ...extra,
});
const day = (n: number) => new Date(Date.UTC(2026, 0, 1) + n * 86_400_000).toISOString();
const answer = (studentId: string, questionId: string, right: boolean | null, n = 0): RatedAnswer => ({ studentId, questionId, right, at: day(n) });

test("estimates go up with steps and marks", () => {
  assert.equal(estimateLevel(question("a", { kind: "mcq", length: 60 })), 1);
  assert.equal(estimateLevel(question("a", { kind: "mcq", length: 60, fromExam: true })), 2);
  assert.equal(estimateLevel(question("a", { kind: "mcq", numberOptions: true })), 3);
  assert.equal(estimateLevel(question("a", { kind: "numeric", marks: 1, markingPoints: 1 })), 2);
  assert.equal(estimateLevel(question("a", { kind: "numeric", marks: 9, markingPoints: 9 })), 5);
  assert.equal(estimateLevel(question("a", { kind: "extended", marks: null, markingPoints: 0 })), 4);
});

test("state results set the starting difficulty when there are any", () => {
  assert.equal(startRating(question("a", { statePct: 50 })), 1000);
  assert.ok(startRating(question("a", { statePct: 10 })) > startRating(question("a", { statePct: 40 })));
  assert.ok(Number.isFinite(startRating(question("a", { statePct: 0 }))) && Number.isFinite(startRating(question("a", { statePct: 100 }))));
  const level = (statePct: number) => rate([question("a", { statePct })], []).questions.get("a")!.level;
  assert.deepEqual([level(92), level(70), level(50), level(24), level(6)], [1, 2, 3, 4, 5]);
  assert.equal(startRating(question("a", { statePct: null })), startRating(question("a")));
});

test("only the first try counts, whatever order answers arrive in", () => {
  const tries = firstTries([answer("s", "q", true, 2), answer("s", "q", false, 1), answer("t", "q", true, 3)]);
  assert.deepEqual(tries.map((t) => [t.studentId, t.right]), [["s", false], ["t", true]]);
});

test("seeing the answer in a self-marked review means later tries don't count", () => {
  assert.deepEqual(firstTries([answer("s", "q", null, 1), answer("s", "q", true, 2)]), []);
});

test("a hard question right lifts a student more than an easy one", () => {
  const easy = rate([question("q", { kind: "mcq", length: 50 })], [answer("s", "q", true)]).students.get("s")!.rating;
  const hard = rate([question("q", { kind: "extended", marks: 6 })], [answer("s", "q", true)]).students.get("s")!.rating;
  assert.ok(hard > easy && easy > 1000);
});

test("a question most students miss becomes harder, and one they get right easier", () => {
  const students = Array.from({ length: 25 }, (_, i) => `s${i}`);
  const { questions } = rate(
    [question("missed"), question("easy"), question("untried")],
    students.flatMap((s, i) => [answer(s, "missed", i % 12 === 0, i), answer(s, "easy", i % 12 !== 0, i)]),
  );
  assert.ok(questions.get("missed")!.level > 3);
  assert.ok(questions.get("easy")!.level < 3);
  assert.equal(questions.get("missed")!.fromResults, true);
  assert.deepEqual([questions.get("untried")!.level, questions.get("untried")!.fromResults], [3, false]);
});

test("flags a question that three students tried and nobody got right", () => {
  const all = ["a", "b", "c"].map((s) => answer(s, "q", false));
  assert.equal(rate([question("q")], all).questions.get("q")!.checkAnswer, true);
  assert.equal(rate([question("q")], all.slice(1)).questions.get("q")!.checkAnswer, false);
  assert.equal(rate([question("q")], [...all, answer("d", "q", true)]).questions.get("q")!.checkAnswer, false);
});

test("a student's rating settles after 30 tries, and the change needs older tries", () => {
  const many = Array.from({ length: 60 }, (_, i) => question(`q${i}`));
  const answers = many.map((q, i) => answer("s", q.id, i >= 30 ? true : i % 2 === 0, i));
  const at = (n: number, upTo = 60) => rate(many, answers.slice(0, upTo), new Date(day(n))).students.get("s")!;
  assert.equal(at(59, 29).settled, false);
  assert.equal(at(59, 30).settled, true);
  assert.equal(at(40).change, null);
  assert.ok(at(59).change! > 0);
});

test("ranking: highest first, ties share a place, unsettled students get none", () => {
  const s = (name: string, rating: number, settled = true) => ({ name, rating: { rating, settled, tries: 0, right: 0, change: null } });
  const ranked = rankStudents([s("new", 1500, false), s("b", 1100), s("a", 1200), s("c", 1100), { name: "none", rating: null }]);
  assert.deepEqual(ranked.map((r) => [r.name, r.place]), [["a", 1], ["b", 2], ["c", 2], ["new", null], ["none", null]]);
});

test("questions nobody has tried don't change a student's rating, so they can be left out", () => {
  const tried = [question("a"), question("b", { kind: "mcq", statePct: 20 })];
  const untried = [question("c"), question("d", { statePct: 90 })];
  const answers = [answer("s", "a", true, 1), answer("t", "a", false, 2), answer("s", "b", false, 3), answer("t", "b", true, 4)];
  const now = new Date(day(5));
  assert.deepEqual(rate(tried, answers, now).students, rate([...untried, ...tried], answers, now).students);
});
