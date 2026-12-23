import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { createAdminClient } from "@/lib/supabase/admin";
import { allRows } from "@/lib/supabase/all-rows";
import { TUTORS_OPEN, activeStudentsByTutor, melbourneMonth, previousMonth } from "@/lib/tutors/rules";

// Admin only (roadmap job B): each tutor's students, and how many were active this month and
// last month (answered a daily review question or tried a quiz). Counts only, no names of students.
export default async function TutorsPage() {
  const profile = await requireRole(["admin"]);
  const admin = createAdminClient();
  const thisMonth = melbourneMonth(new Date());
  const lastMonth = previousMonth(thisMonth);
  // Two days' slack before the 1st, so the start of last month in Melbourne is always included.
  const since = new Date(`${lastMonth}-01T00:00:00Z`);
  since.setUTCDate(since.getUTCDate() - 2);

  const [{ data: tutors }, { data: links }] = await Promise.all([
    admin.from("profiles").select("id, display_name").eq("role", "tutor").order("display_name"),
    admin.from("student_links").select("student_id, linked_user_id").eq("relationship", "tutor"),
  ]);
  const tutorLinks = (links ?? []).map((l) => ({ student_id: l.student_id as string, tutor_id: l.linked_user_id as string }));
  const studentIds = [...new Set(tutorLinks.map((l) => l.student_id))];
  const activity =
    studentIds.length === 0
      ? []
      : [
          ...(
            await allRows<{ id: string; student_id: string; reviewed_at: string }>((from, to) =>
              admin.from("review_logs").select("id, student_id, reviewed_at").in("student_id", studentIds).gte("reviewed_at", since.toISOString()).order("id").range(from, to),
            )
          ).map((r) => ({ student_id: r.student_id, at: r.reviewed_at })),
          ...(
            await allRows<{ id: string; student_id: string; created_at: string }>((from, to) =>
              admin.from("checkpoint_attempts").select("id, student_id, created_at").in("student_id", studentIds).gte("created_at", since.toISOString()).order("id").range(from, to),
            )
          ).map((r) => ({ student_id: r.student_id, at: r.created_at })),
        ];
  const now = activeStudentsByTutor(tutorLinks, activity, thisMonth);
  const before = activeStudentsByTutor(tutorLinks, activity, lastMonth);

  return (
    <SignedInShell profile={profile}>
      <Link href="/mentor/people" className="text-sm text-zinc-600 hover:text-zinc-900">
        ← People
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Tutors</h1>
      {!TUTORS_OPEN && (
        <p className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <strong>Switched off.</strong> Tutors can&apos;t be added or linked, and a tutor who logs in sees &quot;not open yet&quot;.
          Nimesh: no tutors until there are 100+ free or 10+ Premium students.
        </p>
      )}
      <p className="mt-4 text-sm text-zinc-600">
        Active means the student answered a daily review question or tried a quiz that month (Melbourne time).
      </p>
      {(tutors ?? []).length === 0 ? (
        <p className="mt-4 text-zinc-600">No tutors yet.</p>
      ) : (
        <table className="mt-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b border-zinc-200">
              <th className="py-2 pr-2 font-medium">Tutor</th>
              <th className="py-2 pr-2 font-medium">Students</th>
              <th className="py-2 pr-2 font-medium">Active {thisMonth}</th>
              <th className="py-2 font-medium">Active {lastMonth}</th>
            </tr>
          </thead>
          <tbody>
            {(tutors ?? []).map((t) => (
              <tr key={t.id} className="border-b border-zinc-100">
                <td className="py-2 pr-2">{t.display_name}</td>
                <td className="py-2 pr-2">{now.get(t.id)?.students ?? 0}</td>
                <td className="py-2 pr-2">{now.get(t.id)?.active ?? 0}</td>
                <td className="py-2">{before.get(t.id)?.active ?? 0}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </SignedInShell>
  );
}
