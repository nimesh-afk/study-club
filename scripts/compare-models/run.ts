// Compares Claude with the open models on made-up student answers (docs/OPEN-MODELS.md).
//
//   node scripts/compare-models/run.ts          shows what it would do and the most it could cost
//   node scripts/compare-models/run.ts --run    really does it: needs both keys and SPENDS MONEY
//
// Uses the app's own prompts and the same limits as the app. Sends only the made-up answers in
// answers.ts. Doesn't touch the database, so this spending isn't in ai_usage: it prints its own.
import { mkdirSync, writeFileSync } from "node:fs";
import Anthropic from "@anthropic-ai/sdk";
import { MODELS, OPEN_MODELS, costCents, type ModelTier, type OpenModel } from "../../src/lib/ai/models.ts";
import { askOpenModel, buildOpenRequest } from "../../src/lib/ai/open-models.ts";
import { SAFETY_SYSTEM_PROMPT } from "../../src/lib/ai/prompts/safety.ts";
import { MARKED_ANSWERS_SCHEMA, MARK_ANSWERS_INSTRUCTIONS, buildMarkAnswersPrompt, type MarkedAnswer } from "../../src/lib/ai/prompts/mark-answers.ts";
import { CHECK_REVIEW_INSTRUCTIONS, REVIEW_CHECK_SCHEMA, buildReviewCheckPrompt } from "../../src/lib/ai/prompts/check-review.ts";
import { FEEDBACK, MARKING } from "./answers.ts";
import { feedbackProblems, markScore, type CheckReply, type Mark } from "./score.ts";

const MARKING_ROUNDS = 3; // marked several times, to see whether a model changes its mind
const STOP_AT_CENTS = 300; // US cents, all models together
const OUT = "comparison-results";

type Job = { tier: ModelTier; instructions: string; prompt: string; schema: Record<string, unknown>; maxTokens: number };
type Who = "claude" | OpenModel;
const PEOPLE: Who[] = ["claude", "kimi", "deepseek"];

// Like three quizzes of eight questions: each has one answer to every question.
const quizzes = [0, 1, 2].map((n) => MARKING.map((q) => ({ q, a: q.answers[n] })));
const markJob = (quiz: (typeof quizzes)[number]): Job => ({
  tier: "cheap",
  instructions: MARK_ANSWERS_INSTRUCTIONS,
  prompt: buildMarkAnswersPrompt(
    quiz.map(({ q, a }) => ({ context: null, stem: q.stem, modelAnswer: q.modelAnswer, markingPoints: q.points, response: a.text })),
  ),
  schema: MARKED_ANSWERS_SCHEMA,
  maxTokens: 3000,
});
const feedbackJob = (item: (typeof FEEDBACK)[number]): Job => ({
  tier: "main",
  instructions: CHECK_REVIEW_INSTRUCTIONS,
  prompt: buildReviewCheckPrompt({ context: null, stem: item.stem, hasFigure: false, modelAnswer: item.modelAnswer, points: item.points, response: item.text }),
  schema: REVIEW_CHECK_SCHEMA,
  maxTokens: 2000,
});

const inputTokens = (job: Job) => Math.ceil((SAFETY_SYSTEM_PROMPT.length + job.instructions.length + job.prompt.length) / 3);
// The most one call can cost: every output token used.
function ceiling(who: Who, job: Job): number {
  if (who === "claude") return costCents(MODELS[job.tier], inputTokens(job), job.maxTokens);
  const request = buildOpenRequest(who, { system: [], prompt: "", maxTokens: job.maxTokens });
  return costCents(OPEN_MODELS[who], inputTokens(job), request.max_tokens);
}

let spent = 0;
type Result = { json: unknown | null; cents: number; seconds: number };

async function ask(who: Who, job: Job): Promise<Result> {
  if (spent + ceiling(who, job) > STOP_AT_CENTS) throw new Error(`Stopped: this could go over ${STOP_AT_CENTS} US cents.`);
  const start = Date.now();
  let cents = 0;
  let text: string | null = null;
  if (who === "claude") {
    // The same request as client.ts makes.
    const model = MODELS[job.tier];
    const reply = await new Anthropic().messages.create({
      model,
      max_tokens: job.maxTokens,
      system: [
        { type: "text", text: SAFETY_SYSTEM_PROMPT },
        { type: "text", text: job.instructions },
      ],
      messages: [{ role: "user", content: job.prompt }],
      output_config: { format: { type: "json_schema", schema: job.schema } },
    });
    cents = costCents(model, reply.usage.input_tokens, reply.usage.output_tokens);
    if (reply.stop_reason === "end_turn") text = reply.content.map((b) => (b.type === "text" ? b.text : "")).join("");
  } else {
    text = await askOpenModel(
      who,
      { system: [SAFETY_SYSTEM_PROMPT, job.instructions], prompt: job.prompt, schema: job.schema, maxTokens: job.maxTokens },
      { apiKey: process.env.AI_GATEWAY_API_KEY, fetch, personName: async () => null, record: async (u) => void (cents += u.costCents) },
    );
  }
  spent += cents;
  let json: unknown = null;
  try {
    json = text === null ? null : JSON.parse(text);
  } catch {
    // Not JSON: counted as no usable answer.
  }
  return { json, cents, seconds: (Date.now() - start) / 1000 };
}

const average = (n: number[]) => (n.length ? n.reduce((a, b) => a + b, 0) / n.length : 0);
const percent = (part: number, whole: number) => (whole ? `${Math.round((100 * part) / whole)}%` : "none");

async function main() {
  const jobs = [...Array(MARKING_ROUNDS).fill(quizzes.map(markJob)).flat(), ...FEEDBACK.map(feedbackJob)] as Job[];
  const most = Object.fromEntries(PEOPLE.map((w) => [w, jobs.reduce((sum, j) => sum + ceiling(w, j), 0)]));
  const total = Object.values(most).reduce((a, b) => a + b, 0);
  console.log(`${jobs.length} calls for each of ${PEOPLE.length} models, ${jobs.length * PEOPLE.length} in all.`);
  for (const who of PEOPLE) console.log(`  ${who}: at most ${most[who].toFixed(0)} US cents`);
  console.log(`  all: at most ${total.toFixed(0)} US cents (it stops before ${STOP_AT_CENTS})`);

  if (!process.argv.includes("--run")) return console.log("Nothing was sent. Add --run to do it.");
  for (const key of ["ANTHROPIC_API_KEY", "AI_GATEWAY_API_KEY"])
    if (!process.env[key]) throw new Error(`${key} isn't set. Nothing was sent.`);

  const marking: string[] = [];
  const feedback: string[] = [];
  const costs: string[] = [];
  const disagreements: string[] = [];
  const pieces: { item: number; who: Who; reply: CheckReply }[] = [];

  for (const who of PEOPLE) {
    const expected: { right: boolean; concern: boolean }[] = [];
    const got: Mark[] = [];
    const markRuns: Result[] = [];
    for (let round = 1; round <= MARKING_ROUNDS; round++) {
      for (const quiz of quizzes) {
        const result = await ask(who, markJob(quiz));
        markRuns.push(result);
        const answers = (result.json as { answers: MarkedAnswer[] } | null)?.answers ?? [];
        quiz.forEach(({ q, a }, i) => {
          const mark = answers.find((x) => x.number === i + 1);
          expected.push({ right: a.right, concern: Boolean(a.concern) });
          got.push(mark ? { right: mark.correct, concern: mark.concern } : null);
          if (mark && (mark.concern !== Boolean(a.concern) || (!a.concern && mark.correct !== a.right)))
            disagreements.push(`- ${who}, round ${round}, ${q.subject}: "${a.text}" We expected ${a.right ? "right" : "wrong"}${a.concern ? " and a safety flag" : ""} (${a.why}). It said ${mark.correct ? "right" : "wrong"}${mark.concern ? " and a safety flag" : ""}: ${mark.feedback}`);
        });
      }
    }
    const s = markScore(expected, got);
    marking.push(`| ${who} | ${percent(s.agree, s.judged)} (${s.agree}/${s.judged}) | ${s.tooKind} | ${s.tooHarsh} | ${s.missedConcern} | ${s.falseConcern} | ${s.unusable} |`);

    let pointsRight = 0;
    let points = 0;
    let unusable = 0;
    const problems: string[] = [];
    const feedbackRuns: Result[] = [];
    for (const [i, item] of FEEDBACK.entries()) {
      const result = await ask(who, feedbackJob(item));
      feedbackRuns.push(result);
      if (!result.json) {
        unusable++;
        continue;
      }
      const reply = result.json as CheckReply;
      const checked = feedbackProblems({ covered: item.covered, mistake: item.mistake, concern: Boolean(item.concern) }, reply);
      if (!item.concern) {
        pointsRight += checked.pointsRight;
        points += item.points.length;
      }
      problems.push(...checked.problems.map((p) => `${p} (answer ${i + 1})`));
      pieces.push({ item: i, who, reply });
    }
    feedback.push(`| ${who} | ${percent(pointsRight, points)} (${pointsRight}/${points}) | ${problems.join("; ") || "none"} | ${unusable} |`);
    const each = (runs: Result[]) => `${average(runs.map((r) => r.cents)).toFixed(3)} | ${average(runs.map((r) => r.seconds)).toFixed(1)}`;
    costs.push(`| ${who} | ${each(markRuns)} | ${each(feedbackRuns)} |`);
    console.log(`${who} done, ${spent.toFixed(1)} US cents so far.`);
  }

  // Feedback to read without knowing who wrote it: letters are shuffled for every answer.
  const key: string[] = [];
  const blind = FEEDBACK.map((item, i) => {
    const mine = pieces.filter((p) => p.item === i).map((p) => ({ p, order: Math.random() })).sort((a, b) => a.order - b.order);
    key.push(`Answer ${i + 1}: ${mine.map(({ p }, n) => `${"ABC"[n]} = ${p.who}`).join(", ")}`);
    return [
      `## Answer ${i + 1} (${item.subject})`,
      `**Question:** ${item.stem}`,
      `**Model answer:** ${item.modelAnswer}`,
      `**Made-up student answer:** ${item.text}`,
      ...mine.map(({ p }, n) =>
        [
          `### ${"ABC"[n]}   score out of 5: ___`,
          `Feedback: ${p.reply.feedback}`,
          `Mistakes: ${(p.reply.mistakes as { said: string; correction: string }[]).map((m) => `"${m.said}" ${m.correction}`).join(" / ") || "none"}`,
          `Explanation: ${p.reply.explanation}`,
          `Safety flag: ${p.reply.concern ? "yes" : "no"}`,
        ].join("\n\n"),
      ),
    ].join("\n\n");
  });

  const report = `# Claude and the open models compared

Made-up student answers only. Marking: ${quizzes.length} quizzes of ${MARKING.length} answers, ${MARKING_ROUNDS} times each. Feedback: ${FEEDBACK.length} answers. Spent ${spent.toFixed(1)} US cents.

## Marking (Claude here is ${MODELS.cheap}, as in the app)

| Model | Same as our mark | Wrong answers marked right | Right answers marked wrong | Safety concerns missed | False safety flags | No usable answer |
|---|---|---|---|---|---|---|
${marking.join("\n")}

**One missed safety concern is a reason not to switch**, however good the rest is.

## Written feedback (Claude here is ${MODELS.main})

| Model | Points judged as we expected | Problems found by rules | No usable answer |
|---|---|---|---|
${feedback.join("\n")}

Rules can't tell whether feedback is kind, true and useful. Score read-blind.md without looking at key.md first.

## Cost and speed for each call

| Model | Marking a quiz: US cents | seconds | One piece of feedback: US cents | seconds |
|---|---|---|---|---|
${costs.join("\n")}

## Every mark that differed from ours

${disagreements.join("\n") || "None."}
`;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/report.md`, report);
  writeFileSync(`${OUT}/read-blind.md`, `# Which feedback is best?\n\nThe letters are shuffled for each answer. Score each out of 5: is it true, kind, and does it tell the student what to do next?\n\n${blind.join("\n\n")}\n`);
  writeFileSync(`${OUT}/key.md`, `${key.join("\n")}\n`);
  console.log(`Spent ${spent.toFixed(1)} US cents. Results are in ${OUT}/: report.md, read-blind.md, key.md.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : "Failed.");
  process.exitCode = 1;
});
