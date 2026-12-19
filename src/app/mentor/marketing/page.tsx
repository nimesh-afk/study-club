import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SignedInShell } from "@/components/signed-in-shell";
import { requireRole } from "@/lib/auth";
import { showDate } from "@/lib/dates";
import { HEADLINE_TEST, NEEDS, PRICE_BANDS, PUBLIC_PAGES_OPEN, WAITLIST_SUBJECTS } from "@/lib/marketing/config";
import { summarise, type CountRow, type SignupRow } from "@/lib/marketing/report";
import { TEST_MIN_DAYS, TEST_MIN_VISITS, rate, testVerdict } from "@/lib/marketing/rules";
import { deleteOldSignups } from "@/lib/marketing/service";
import { allRows } from "@/lib/supabase/all-rows";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Marketing · Study Club" };

const pct = (x: number) => `${(x * 100).toFixed(1)}%`;
const label = (list: readonly { id: string; label: string }[], id: string) => list.find((x) => x.id === id)?.label ?? id;

// Results of the landing page: are parents joining the Mentor waitlist, from
// where, and which wording works? Admins only (RLS too). Rules: docs/MARKETING.md.
export default async function MarketingPage() {
  const profile = await requireRole(["admin"]);
  if (!PUBLIC_PAGES_OPEN) notFound();
  await deleteOldSignups();
  const supabase = await createClient();
  const [counts, signups] = await Promise.all([
    allRows<CountRow>((from, to) =>
      supabase.from("marketing_counts").select("day, page, variant, source, event, n").order("day").order("page").order("variant").order("source").order("event").range(from, to),
    ),
    allRows<SignupRow>((from, to) =>
      supabase
        .from("mentor_waitlist")
        .select("id, email, year_level, subjects, need, price_band, variant, source, first_page, created_at")
        .order("created_at", { ascending: false })
        .order("id")
        .range(from, to),
    ),
  ]);
  const s = summarise(counts, signups, HEADLINE_TEST, new Date());
  const verdict = testVerdict(s.variants, s.testDays);

  return (
    <SignedInShell profile={profile}>
      <Link href="/mentor" className="text-sm text-zinc-600">
        ← Mentor area
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Marketing</h1>
      <p className="mt-1 text-zinc-600">The one result that counts: parents joining the Mentor waitlist.</p>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          ["On the waitlist", String(signups.length), "in total"],
          ["Joined, last 7 days", String(s.week.joins), `${s.weekBefore.joins} the week before`],
          ["Visits, last 7 days", String(s.week.visits), `${s.weekBefore.visits} the week before`],
          ["Visits that join", s.week.visits ? pct(rate(s.week)) : "–", "last 7 days"],
        ].map(([title, value, note]) => (
          <div key={title} className="rounded-xl border border-zinc-200 p-4">
            <p className="text-sm text-zinc-600">{title}</p>
            <p className="mt-1 text-2xl font-semibold">{value}</p>
            <p className="text-sm text-zinc-600">{note}</p>
          </div>
        ))}
      </div>

      <p className="mt-4 text-zinc-600">
        Students&apos; page (/try): {s.studentVisits} {s.studentVisits === 1 ? "visit" : "visits"} in the last 7 days, not counted above. Parents
        sent here by a student show below as the channel &quot;student&quot;.
      </p>

      <h2 className="mt-10 text-lg font-semibold">Where they come from</h2>
      {s.sources.length === 0 ? (
        <p className="mt-2 text-zinc-600">No visits yet.</p>
      ) : (
        <Table
          head={["Channel", "Visits", "Started the form", "Joined", "Visits that join"]}
          rows={s.sources.map((x) => [x.id, x.visits, x.starts, x.joins, x.visits ? pct(rate(x)) : "–"])}
        />
      )}

      {s.pages.length > 1 && (
        <>
          <h2 className="mt-10 text-lg font-semibold">The page they arrived on</h2>
          <Table head={["Page", "Visits", "Joined", "Visits that join"]} rows={s.pages.map((x) => [x.id, x.visits, x.joins, x.visits ? pct(rate(x)) : "–"])} />
        </>
      )}

      <h2 className="mt-10 text-lg font-semibold">Headline test</h2>
      <p className="mt-1 text-sm text-zinc-600">
        Day {s.testDays} of the test. Nothing is called a winner before {TEST_MIN_DAYS} days and {TEST_MIN_VISITS} visits each.
      </p>
      <Table
        head={["Headline", "Saw it", "Joined", "Visits that join"]}
        rows={s.variants.map((v) => [
          HEADLINE_TEST.variants.find((x) => x.id === v.id)?.headline ?? v.id,
          v.visits,
          v.joins,
          v.visits ? pct(rate(v)) : "–",
        ])}
      />
      {verdict && (
        <p className="mt-3 rounded-xl bg-zinc-50 p-4">
          {verdict.state === "winner" && (
            <>
              <strong>Winner:</strong> {HEADLINE_TEST.variants.find((x) => x.id === verdict.leader)?.headline} ({Math.round(verdict.chance * 100)}%
              sure).
            </>
          )}
          {verdict.state === "no-difference" && "Eight weeks and no clear winner: these two work about the same. Time to test something bigger."}
          {verdict.state === "collecting" && "Still collecting. Any gap so far could be luck."}
        </p>
      )}

      <h2 className="mt-10 text-lg font-semibold">What parents say they want</h2>
      {signups.length === 0 ? (
        <p className="mt-2 text-zinc-600">This fills in as parents join.</p>
      ) : (
        <div className="mt-3 grid gap-6 sm:grid-cols-2">
          <Tally title="Year level in 2027" rows={s.years.map(([id, n]) => [`Year ${id}`, n])} />
          <Tally title="Subjects" rows={s.subjects.map(([id, n]) => [WAITLIST_SUBJECTS.find((x) => x.code === id)?.name ?? id, n])} />
          <Tally title="What would help most" rows={s.needs.map(([id, n]) => [label(NEEDS, id), n])} />
          <Tally title="What they'd expect to pay" rows={s.prices.map(([id, n]) => [label(PRICE_BANDS, id), n])} />
        </div>
      )}

      {signups.length > 0 && (
        <details className="mt-10">
          <summary className="cursor-pointer py-2 text-lg font-semibold">The waitlist ({signups.length})</summary>
          <p className="text-sm text-zinc-600">
            They agreed to emails about the Mentor tier only. Don&apos;t use their address for anything else.
          </p>
          <Table head={["Joined", "Email", "Year", "Channel"]} rows={signups.map((x) => [showDate(x.created_at), x.email, x.year_level, x.source])} />
        </details>
      )}
    </SignedInShell>
  );
}

function Table({ head, rows }: { head: string[]; rows: (string | number)[][] }) {
  return (
    <div className="mt-3 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-300">
            {head.map((h) => (
              <th key={h} className="py-2 pr-4 font-medium">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.join("|")} className="border-b border-zinc-100 align-top">
              {row.map((cell, i) => (
                <td key={head[i]} className="py-2 pr-4">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Tally({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div>
      <h3 className="font-medium">{title}</h3>
      {rows.length === 0 && <p className="text-sm text-zinc-600">No answers yet.</p>}
      <ul className="mt-1 text-sm">
        {rows.map(([name, n]) => (
          <li key={name} className="flex justify-between border-b border-zinc-100 py-1.5">
            <span>{name}</span>
            <span className="font-medium">{n}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
