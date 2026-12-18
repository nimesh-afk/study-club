import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { FeedbackNews } from "@/components/feedback-news";
import { SignedInShell } from "@/components/signed-in-shell";
import { StudentDashboard, StudentList } from "@/components/student-dashboard";
import { loadDashboards } from "@/lib/progress/dashboards";

// Parents: the dashboard for their child, or a list first if they have more than one.
export default async function ParentHome({ searchParams }: PageProps<"/parent">) {
  const profile = await requireRole(["parent"]);
  const { student: id } = await searchParams;
  const students = await loadDashboards();
  const shown = students.length === 1 ? students[0] : students.find((s) => s.id === id);

  return (
    <SignedInShell profile={profile}>
      {shown ? (
        <>
          {students.length > 1 && (
            <Link href="/parent" className="text-sm text-zinc-600">
              ← Your children
            </Link>
          )}
          <FeedbackNews userId={profile.id} />
          <div className="mt-2">
            <StudentDashboard student={shown} />
          </div>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-semibold">Your children</h1>
          <FeedbackNews userId={profile.id} />
          <div className="mt-4">
            {students.length > 0 ? (
              <StudentList students={students} href="/parent" />
            ) : (
              <p className="text-zinc-600">No children are linked to your account yet.</p>
            )}
          </div>
        </>
      )}
    </SignedInShell>
  );
}
