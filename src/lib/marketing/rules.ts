// Rules for the landing page and its numbers. Pure functions (tests beside it).
import { MAX_SUBJECTS, NEEDS, PRICE_BANDS, SOURCES, WAITLIST_MONTHS, WAITLIST_SUBJECTS, type Source, type Variant } from "./config.ts";

// Where a visitor came from: our own ?from= label first, then the site they clicked on.
export function sourceFrom(label: string | null, referrer: string, ownHost: string): Source {
  if (label) return (SOURCES as readonly string[]).includes(label) ? (label as Source) : "other";
  let host = "";
  try {
    host = new URL(referrer).hostname;
  } catch {
    return "direct";
  }
  if (host === ownHost) return "direct";
  if (/(^|\.)(google|bing|duckduckgo|ecosia)\./.test(host)) return "search";
  if (/(^|\.)facebook\.com$/.test(host)) return "facebook";
  if (/(^|\.)instagram\.com$/.test(host)) return "instagram";
  if (/(^|\.)(linkedin\.com|lnkd\.in)$/.test(host)) return "linkedin";
  return "other";
}

// The same visitor keeps seeing the same wording, without us storing anything:
// the choice is worked out from a number made on the spot.
export function pickVariant(variants: [Variant, ...Variant[]], hash: number): Variant {
  return variants[hash % variants.length] ?? variants[0];
}

export type WaitlistEntry = {
  email: string;
  year_level: number;
  subjects: string[];
  need: string | null;
  price_band: string | null;
};
export type WaitlistCheck = { ok: true; entry: WaitlistEntry } | { ok: false; message: string };

const EMAIL = /^[^\s@<>",;]+@[^\s@<>",;]+\.[a-z]{2,}$/;

export function checkWaitlistEntry(input: {
  email: string;
  year: string;
  subjects: string[];
  need: string;
  price: string;
  agreed: boolean;
}): WaitlistCheck {
  const email = input.email.trim().toLowerCase();
  if (email.length > 200 || !EMAIL.test(email)) return { ok: false, message: "Enter your email address, like name@example.com." };
  const year = Number(input.year);
  if (![10, 11, 12].includes(year)) return { ok: false, message: "Choose your child's year level in 2027." };
  const subjects = WAITLIST_SUBJECTS.map((s) => s.code as string).filter((code) => input.subjects.includes(code));
  if (subjects.length === 0) return { ok: false, message: "Choose at least one subject." };
  if (subjects.length > MAX_SUBJECTS) return { ok: false, message: `Choose up to ${MAX_SUBJECTS} subjects.` };
  if (!input.agreed) return { ok: false, message: "Tick the box to say you're the parent or carer and we can email you." };
  return {
    ok: true,
    entry: {
      email,
      year_level: year,
      subjects,
      need: NEEDS.find((n) => n.id === input.need)?.id ?? null,
      price_band: PRICE_BANDS.find((p) => p.id === input.price)?.id ?? null,
    },
  };
}

// ---------------------------------------------------------------------------
// Which wording is winning?

export const TEST_MIN_DAYS = 14;
export const TEST_MIN_VISITS = 100; // for each wording
export const TEST_MAX_DAYS = 56;
export const TEST_SURE = 0.95;

export type VariantResult = { id: string; visits: number; joins: number };
export type Verdict =
  | { state: "collecting"; chance: number; leader: string }
  | { state: "winner"; chance: number; leader: string }
  | { state: "no-difference"; chance: number; leader: string };

export const rate = (r: { visits: number; joins: number }) => (r.visits > 0 ? r.joins / r.visits : 0);

// Area under the normal curve up to z (Abramowitz and Stegun 26.2.17).
function normalBelow(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const tail =
    (Math.exp((-z * z) / 2) / Math.sqrt(2 * Math.PI)) *
    t *
    (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - tail : tail;
}

// The chance that `a` really is better than `b`, given what we've seen so far.
export function chanceBetter(a: VariantResult, b: VariantResult): number {
  const estimate = (r: VariantResult) => {
    const n = Math.max(r.visits, r.joins) + 2;
    const p = (r.joins + 1) / n;
    return { p, variance: (p * (1 - p)) / (n + 1) };
  };
  const x = estimate(a);
  const y = estimate(b);
  return normalBelow((x.p - y.p) / Math.sqrt(x.variance + y.variance));
}

// Never call a winner early: enough days, enough visitors, and 95% sure.
export function testVerdict(results: VariantResult[], days: number): Verdict | null {
  if (results.length < 2) return null;
  const [first, second] = [...results].sort((a, b) => rate(b) - rate(a) || b.visits - a.visits);
  const chance = chanceBetter(first, second);
  const found = { chance, leader: first.id };
  const enough = days >= TEST_MIN_DAYS && results.every((r) => r.visits >= TEST_MIN_VISITS);
  if (enough && chance >= TEST_SURE) return { state: "winner", ...found };
  if (days >= TEST_MAX_DAYS) return { state: "no-difference", ...found };
  return { state: "collecting", ...found };
}

// Sign-ups made before this are deleted.
export function signupCutoff(now: Date): Date {
  const cutoff = new Date(now);
  cutoff.setUTCMonth(cutoff.getUTCMonth() - WAITLIST_MONTHS);
  return cutoff;
}
