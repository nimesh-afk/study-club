// Checkpoint quiz rules (CLAUDE.md 1, step 2). Pure functions, no I/O.

export const CHECKPOINT_MIN = 5;
export const CHECKPOINT_MAX = 8;
// Extended answers need several marking points: too harsh for a 100% gate.
// Questions that need a figure are used only once the figure has been added.
export const CHECKPOINT_KINDS = ["mcq", "numeric", "short"] as const;
export type CheckpointKind = (typeof CHECKPOINT_KINDS)[number];

function shuffle<T>(items: T[], random: () => number): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Picks up to CHECKPOINT_MAX questions at random, avoiding the previous
// attempt's questions where the bank is big enough. Returns [] if there are
// fewer than CHECKPOINT_MIN questions in the bank.
export function pickCheckpoint(
  available: string[],
  previous: string[],
  random: () => number = Math.random,
): string[] {
  const unique = [...new Set(available)];
  if (unique.length < CHECKPOINT_MIN) return [];
  const count = Math.min(CHECKPOINT_MAX, unique.length);
  const before = new Set(previous);
  const fresh = shuffle(unique.filter((id) => !before.has(id)), random);
  const repeats = shuffle(unique.filter((id) => before.has(id)), random);
  return shuffle([...fresh, ...repeats].slice(0, count), random);
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻";
const PLAIN = "0123456789+-";
const NUMBER = String.raw`(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?`;

// Reads a number typed by a student. Units after it are ignored. It understands
// "0.0251", "2.51e-2", "2.51 x 10^-2", "2.51×10⁻²", "10^-3", fractions
// ("3/8", "-1/2", "1 1/2") and an answer written as "k = 50" or "$360".
export function parseStudentNumber(text: string): number | null {
  const cleaned = text
    .replace(/^.*[=≈]/, "")
    .replace(/[,$]/g, "")
    .replace(/[−–]/g, "-")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁺⁻]+/g, (run) => "^" + [...run].map((c) => PLAIN[SUPERSCRIPTS.indexOf(c)]).join(""))
    .trim();
  // "1 1/2" must be read before the spaces go, or it becomes "11/2".
  const mixed = cleaned.match(/^([+-]?)\s*(\d+)\s+(\d+)\s*\/\s*(\d+)/);
  if (mixed) {
    const value = Number(mixed[2]) + Number(mixed[3]) / Number(mixed[4]);
    return Number.isFinite(value) ? (mixed[1] === "-" ? -value : value) : null;
  }
  const compact = cleaned
    .replace(/\s+/g, "")
    .replace(/[×x*]10\^?/i, "e")
    .replace(/^([+-]?)10\^/, "$11e");
  const match = compact.match(new RegExp(`^([+-]?${NUMBER})(?:/(${NUMBER}))?`, "i"));
  if (!match) return null;
  const value = Number(match[1]) / (match[2] === undefined ? 1 : Number(match[2]));
  return Number.isFinite(value) ? value : null;
}

export function numericCorrect(expected: number, tolerancePct: number, response: string): boolean {
  const given = parseStudentNumber(response);
  if (given === null) return false;
  if (expected === 0) return Math.abs(given) < 1e-9;
  // The tiny extra covers rounding inside the computer, not the student's.
  const allowed = (Math.abs(expected) * Math.max(0, tolerancePct)) / 100 + Math.abs(expected) * 1e-9;
  return Math.abs(given - expected) <= allowed;
}

export function mcqCorrect(correctOption: string, response: string): boolean {
  return response.trim().toUpperCase() === correctOption.trim().toUpperCase();
}

// After a wrong choice, the results say why the right option is right (the daily
// review does too). Number answers already show their working with the answer.
export function mcqFeedback(correct: boolean, explanation: string | undefined): string {
  return correct ? "" : (explanation ?? "").trim();
}
