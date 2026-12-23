import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { SignedInShell } from "@/components/signed-in-shell";
import { StudentDashboard, StudentList } from "@/components/student-dashboard";
import { loadDashboards } from "@/lib/progress/dashboards";
import { TUTORS_OPEN } from "@/lib/tutors/rules";
import { recentQuizCounts } from "@/lib/tutors/service";

// Tutors (roadmap job B): the same dashboard parents see, for each of their own students, plus
// how many quizzes were tried and passed this week. Never answers, notes or failed questions.
export default async function TutorHome({ searchParams }: PageProps<"/tutor">) {
  const profile = await requireRole(["tutor"]);
  if (!TUTORS_OPEN)
    return (
      <SignedInShell profile={profile}>
        <h1 className="text-2xl font-semibold">Not open yet</h1>
        <p className="mt-2 text-zinc-600">Tutor accounts aren&apos;t open yet. The club admin will let you know when they are.</p>
      </SignedInShell>
    );

  const { student: id } = await searchParams;
  // RLS: only students linked to this tutor.
  const students = await loadDashboards();
  const shown = students.length === 1 ? students[0] : students.find((s) => s.id === id);
  // Only for a student the RLS check above returned.
  const quizzes = shown ? await recentQuizCounts(shown.id) : null;

  return (
    <SignedInShell profile={profile}>
      {shown ? (
        <>
          {students.length > 1 && (
            <Link href="/tutor" className="text-sm text-zinc-600">
              ← Your students
            </Link>
          )}
          <div className="mt-2">
            <StudentDashboard student={shown} />
          </div>
          <p className="mt-6 rounded-xl border border-zinc-200 p-4">
            Quizzes in the last 7 days: <strong>{quizzes?.tried ?? 0}</strong> tried, <strong>{quizzes?.passed ?? 0}</strong> passed.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Your students</h1>
          <div className="mt-4">
            {students.length > 0 ? (
              <StudentList students={students} href="/tutor" />
            ) : (
              <p className="text-zinc-600">No students are linked to your account yet.</p>
            )}
          </div>
        </>
      )}
    </SignedInShell>
  );
}
