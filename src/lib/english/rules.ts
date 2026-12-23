// English 3/4, argument analysis (roadmap job C; design: docs/ENGLISH.md). Pure rules, with tests.
// Study Club writes every persuasive text itself: no set texts, VCAA exam material or study guides.

// Switched off until Nimesh says yes, an English teacher has checked 20 sample pieces of feedback,
// and (if drafts are ever saved) the privacy wording is approved. While false, the pages are
// "not found" and nothing calls the AI.
export const ENGLISH_OPEN: boolean = false;

// What feedback is given against: our own wording of what an argument analysis is judged on.
// Not VCAA's criteria text. The AI comments on each one and never gives a mark.
export const CRITERIA = [
  {
    key: "argument",
    title: "Understanding the argument",
    describe: "Shows what the writer's main contention and supporting arguments are, who they are trying to persuade, and how their point of view and tone develop through the piece.",
  },
  {
    key: "persuasion",
    title: "How the writer persuades",
    describe: "Explains how particular arguments, language choices and any visuals are meant to affect the audience: what readers are positioned to think or feel, and why that helps the writer's case.",
  },
  {
    key: "evidence",
    title: "Using the text",
    describe: "Chooses short, apt quotations and references and weaves them into sentences, then analyses them rather than only describing or retelling.",
  },
  {
    key: "expression",
    title: "Writing clearly",
    describe: "Organises the analysis logically (often following the piece's development), links ideas, and uses precise, varied vocabulary for persuasive techniques and effects, with controlled spelling and grammar.",
  },
] as const;
export type CriterionKey = (typeof CRITERIA)[number]["key"];

// About 250 to 1,200 words: enough to judge, and longer than any exam response.
export const MIN_WORDS = 250;
export const MAX_WORDS = 1200;
// At most this many pieces of feedback a day for each student (cost and loops).
export const DAILY_FEEDBACK = 3;
export const FEEDBACK_PURPOSE = "argument_feedback";

export function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

// What's wrong with the piece before it's sent, or null if it's fine.
export function pieceProblem(text: string): string | null {
  const words = wordCount(text);
  if (words < MIN_WORDS) return `Write a little more first: at least ${MIN_WORDS} words (you have ${words}).`;
  if (words > MAX_WORDS) return `That's longer than an exam piece. Keep it under ${MAX_WORDS} words (you have ${words}).`;
  return null;
}

export type CriterionFeedback = { key: CriterionKey; strength: string; next_step: string };
export type WritingFeedback = { criteria: CriterionFeedback[]; overall: string; try_next: string };

// A comment that gives a mark, grade or score is dropped: the AI never predicts a mark.
const LOOKS_LIKE_A_MARK = /\bout of \d+|\b\d+(\.\d+)?\s*(\/|out of)\s*\d+\b|\b(score|mark|grade)\s*(of|:|is|would be)\s*\S+|\b[A-E][+-]?\s+grade\b|\bstudy score\b/i;

function clean(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim();
  if (!t || LOOKS_LIKE_A_MARK.test(t)) return "";
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
}

// Keeps one entry for each criterion, in our order, with short comments and no marks.
// Comments are capped so the AI can't hand back a rewritten essay.
export function tidyFeedback(raw: WritingFeedback): WritingFeedback {
  return {
    criteria: CRITERIA.map(({ key }) => {
      const found = raw.criteria.find((c) => c.key === key);
      return { key, strength: clean(found?.strength ?? "", 320), next_step: clean(found?.next_step ?? "", 320) };
    }),
    overall: clean(raw.overall, 320),
    try_next: clean(raw.try_next, 240),
  };
}
