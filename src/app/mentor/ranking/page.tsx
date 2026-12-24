import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { ImprovementText } from "@/components/improvement-text";
import { RatingChange } from "@/components/rating-change";
import { percent } from "@/lib/progress/scores";
import { rankStudents, STUDENT_MIN_TRIES } from "@/lib/ratings/ratings";
import { subjectRatings } from "@/lib/ratings/service";
import { BackLink } from "@/components/back-link";

// Mentors and admins only (CLAUDE.md 9, 17 Dec 2026): students ranked in each
// subject. Mentors see the students linked to them, admins see everyone (RLS).
export default async function RankingPage() {
  const profile = await requireRole(["mentor", "admin"]);
  const supabase = await createClient();
  const [{ data: students }, { data: subjects }, { data: enrolments }] = await Promise.all([
    supabase.from("profiles").select("id, display_name").eq("role", "student").order("display_name"),
    supabase.from("subjects").select("id, name").order("name"),
    supabase.from("student_subjects").select("student_id, subject_id"),
  ]);
  const admin = createAdminClient();
  const boards = (
    await Promise.all(
      (subjects ?? []).map(async (subject) => {
        const enrolled = (students ?? []).filter((s) =>
          (enrolments ?? []).some((e) => e.student_id === s.id && e.subject_id === subject.id),
        );
        if (enrolled.length === 0) return null;
        const { students: ratings, improvement } = await subjectRatings(admin, subject.id);
        return { subject, rows: rankStudents(enrolled.map((s) => ({ ...s, rating: ratings.get(s.id) ?? null, improvement: improvement.get(s.id) ?? null }))) };
      }),
    )
  ).filter((b) => b !== null);

  return (
    <SignedInShell profile={profile}>
      <BackLink href="/mentor">Mentor area</BackLink>
      <h1 className="text-2xl font-semibold">Student ranking</h1>
      <p className="mt-1 text-zinc-600">
        {profile.role === "admin" ? "Every student." : "Students linked to you."} Only mentors and the admin see this page.
        Students see just their own rating, and parents see neither.
      </p>
      <p className="mt-2 text-sm text-zinc-600">
        Everyone starts at 1000. Only the first try at each question counts, harder questions count for more, and answers
        students mark themselves are left out. Speed is shown but doesn&apos;t change the rating. A student gets a place after {STUDENT_MIN_TRIES} first tries.
      </p>
      {boards.length === 0 && <p className="mt-6 text-zinc-600">No students are enrolled in a subject yet.</p>}
      {boards.map(({ subject, rows }) => (
        <section key={subject.id} className="mt-8">
          <h2 className="font-semibold">{subject.name}</h2>
          <ol className="mt-2 divide-y divide-zinc-200 rounded-xl border border-zinc-200">
            {rows.map((s) => (
              <li key={s.id} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 sm:flex-nowrap">
                <span className="w-6 shrink-0 text-center text-lg font-semibold">{s.place ?? "–"}</span>
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{s.display_name}</p>
                  <p className="text-sm text-zinc-600">
                    {s.rating
                      ? `${s.rating.tries} first ${s.rating.tries === 1 ? "try" : "tries"} · ${percent(s.rating.right, s.rating.tries)}% right`
                      : "No answers yet"}
                  </p>
                  <p className="hidden text-sm text-zinc-600 sm:block">
                    <ImprovementText improvement={s.improvement} />
                  </p>
                </div>
                <div className="text-right">
                  {s.rating?.settled ? (
                    <>
                      <p className="text-lg font-semibold">{s.rating.rating}</p>
                      <p className="text-xs text-zinc-600">
                        <RatingChange change={s.rating.change} />
                      </p>
                    </>
                  ) : (
                    <p className="text-sm text-zinc-600">Not enough yet</p>
                  )}
                </div>
                {/* Its own full-width line on a phone. */}
                <p className="w-full pl-10 text-sm text-zinc-600 sm:hidden">
                  <ImprovementText improvement={s.improvement} />
                </p>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </SignedInShell>
  );
}
