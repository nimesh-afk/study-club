import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { FeedbackNews } from "@/components/feedback-news";
import { SignedInShell } from "@/components/signed-in-shell";
import { StudentDashboard, StudentList } from "@/components/student-dashboard";
import { YourChildsData } from "@/components/your-childs-data";
import { currentBillingMode } from "@/lib/billing/stripe";
import { showDate } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import { loadDashboards } from "@/lib/progress/dashboards";

// Parents: the dashboard for their child, or a list first if they have more than one.
export default async function ParentHome({ searchParams }: PageProps<"/parent">) {
  const profile = await requireRole(["parent"]);
  const { student: id } = await searchParams;
  const students = await loadDashboards();
  const shown = students.length === 1 ? students[0] : students.find((s) => s.id === id);
  // RLS: requests about this parent's own children.
  const { data: request } = shown
    ? await (await createClient()).from("deletion_requests").select("created_at").eq("student_id", shown.id).maybeSingle()
    : { data: null };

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
          {currentBillingMode() !== "off" && (
            <Link
              href={`/parent/plan?student=${shown.id}`}
              className="mt-8 flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-4 hover:bg-zinc-50"
            >
              <span className="font-semibold">{shown.name}&apos;s plan and payments</span>
              <span aria-hidden>→</span>
            </Link>
          )}
          <YourChildsData studentId={shown.id} name={shown.name} requestedOn={request ? showDate(request.created_at) : null} />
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
