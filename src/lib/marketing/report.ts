// Adds up the landing page's numbers for the Marketing page. Pure functions.
import { STUDENT_PAGE, type MarketingEvent, type Variant } from "./config.ts";

export type CountRow = { day: string; page: string; variant: string; source: string; event: MarketingEvent; n: number };
export type SignupRow = {
  id: string;
  email: string;
  year_level: number;
  subjects: string[];
  need: string | null;
  price_band: string | null;
  variant: string;
  source: string;
  first_page: string;
  created_at: string;
};

const DAY = 24 * 60 * 60 * 1000;
const melbourneDay = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: "Australia/Melbourne" });
// Days from one calendar day to another ("2026-12-20" style).
const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

function tally(values: (string | null)[]): [string, number][] {
  const totals = new Map<string, number>();
  for (const v of values) if (v) totals.set(v, (totals.get(v) ?? 0) + 1);
  return [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function summarise(
  allCounts: CountRow[],
  signups: SignupRow[],
  headlineTest: { started: string; variants: Variant[] },
  now: Date,
) {
  const today = melbourneDay(now);
  // Students can't join the waitlist, so their page would only make the parents' page look worse.
  const counts = allCounts.filter((r) => r.page !== STUDENT_PAGE);
  const add = (rows: CountRow[], event: CountRow["event"]) => rows.filter((r) => r.event === event).reduce((sum, r) => sum + r.n, 0);
  const joined = signups.map((s) => ({ ...s, day: melbourneDay(new Date(s.created_at)) }));
  // "Last 7 days" is today and the six days before it.
  const week = (back: number) => {
    const inWeek = (day: string) => {
      const ago = daysBetween(day, today);
      return ago >= back * 7 && ago < (back + 1) * 7;
    };
    return { visits: add(counts.filter((r) => inWeek(r.day)), "visit"), joins: joined.filter((s) => inWeek(s.day)).length };
  };

  const sourceIds = [...new Set([...counts.map((r) => r.source), ...signups.map((s) => s.source)])];
  const sources = sourceIds
    .map((id) => {
      const rows = counts.filter((r) => r.source === id);
      return { id, visits: add(rows, "visit"), starts: add(rows, "form_start"), joins: signups.filter((s) => s.source === id).length };
    })
    .sort((a, b) => b.joins - a.joins || b.visits - a.visits);

  const pages = [...new Set([...counts.filter((r) => r.event === "visit").map((r) => r.page), ...signups.map((s) => s.first_page)])]
    .map((id) => ({
      id,
      visits: add(counts.filter((r) => r.page === id), "visit"),
      joins: signups.filter((s) => s.first_page === id).length,
    }))
    .sort((a, b) => b.joins - a.joins || b.visits - a.visits);

  const studentVisits = add(
    allCounts.filter((r) => r.page === STUDENT_PAGE && daysBetween(r.day, today) < 7),
    "visit",
  );

  return {
    studentVisits,
    pages,
    week: week(0),
    weekBefore: week(1),
    sources,
    variants: headlineTest.variants.map((v) => ({
      id: v.id,
      // Everyone who saw this headline, whichever page they arrived on.
      visits: add(counts.filter((r) => r.variant === v.id), "view"),
      joins: signups.filter((s) => s.variant === v.id).length,
    })),
    testDays: Math.max(0, daysBetween(headlineTest.started, today)),
    years: tally(signups.map((s) => String(s.year_level))),
    subjects: tally(signups.flatMap((s) => s.subjects)),
    needs: tally(signups.map((s) => s.need)),
    prices: tally(signups.map((s) => s.price_band)),
  };
}
