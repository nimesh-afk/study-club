import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { FeedbackNews } from "@/components/feedback-news";
import { SignedInShell } from "@/components/signed-in-shell";
import { StudentDashboard, StudentList } from "@/components/student-dashboard";
import { showDateTime } from "@/lib/dates";
import { loadDashboards } from "@/lib/progress/dashboards";
import { PUBLIC_PAGES_OPEN } from "@/lib/marketing/config";
import { createClient } from "@/lib/supabase/server";
import { reviewSafetyFlag } from "./actions";
import { BackLink } from "@/components/back-link";

// Mentors (and the admin): safety flags, their students' dashboard, then the tools.
const weekAgo = () => new Date(Date.now() - 7 * 86_400_000).toISOString();

export default async function MentorHome({ searchParams }: PageProps<"/mentor">) {
  const profile = await requireRole(["mentor", "admin"]);
  const { student: id } = await searchParams;
  const students = await loadDashboards();
  const shown = students.find((s) => s.id === id);
  const supabase = await createClient();
  // RLS: linked mentors and admins only.
  const { data: flags } = await supabase
    .from("safety_flags")
    .select("id, student_id, source, reason, created_at")
    .is("reviewed_at", null)
    .order("created_at", { ascending: false })
    .limit(20);
  const studentIds = [...new Set((flags ?? []).map((f) => f.student_id))];
  const { data: people } = studentIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", studentIds)
    : { data: [] };
  // Suggestions about the app that still need an answer (admins answer them).
  const { count: waiting } =
    profile.role === "admin"
      ? await supabase.from("app_feedback").select("id", { count: "exact", head: true }).eq("status", "new")
      : { count: 0 };
  // Parents who asked for an account to be deleted (RLS: admins, and the parents themselves).
  const { count: deletions } = await supabase.from("deletion_requests").select("student_id", { count: "exact", head: true });
  // Students who joined by themselves this week. Nobody says yes to them first, so tell the admin.
  const { count: joined } =
    profile.role === "admin"
      ? await supabase.from("profiles").select("id", { count: "exact", head: true }).eq("agrees_for_self", true).gte("created_at", weekAgo())
      : { count: 0 };
  // Questions students flagged that still need a decision (RLS: linked students, or all for an admin).
  const { count: flagged } = await supabase.from("question_flags").select("id", { count: "exact", head: true }).eq("status", "open");
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.display_name]));

  if (shown)
    return (
      <SignedInShell profile={profile}>
        <BackLink href="/mentor">All students</BackLink>
        <div className="">
          <StudentDashboard student={shown} />
        </div>
      </SignedInShell>
    );

  return (
    <SignedInShell profile={profile}>
      <h1 className="text-2xl font-semibold">Mentor area</h1>
      {(joined ?? 0) > 0 && (
        <p className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-1">
          <Link href="/mentor/people" className="flex min-h-11 items-center font-medium underline">
            {joined === 1 ? "1 student" : `${joined} students`} joined in the last 7 days
          </Link>
        </p>
      )}
      {(flags ?? []).length > 0 && (
        <section className="mt-4 rounded-xl border border-red-200 bg-red-50 p-4">
          <h2 className="font-semibold text-red-900">Please check in</h2>
          <ul className="mt-2 flex flex-col gap-3">
            {(flags ?? []).map((f) => (
              <li key={f.id} className="text-sm">
                <p>
                  <strong>{nameOf.get(f.student_id) ?? "A student"}</strong> ·{" "}
                  {showDateTime(f.created_at)} · {f.source}
                </p>
                <p className="mt-1">{f.reason}</p>
                <form action={reviewSafetyFlag} className="mt-2">
                  <input type="hidden" name="id" value={f.id} />
                  <button className="rounded-lg border border-red-300 bg-white px-3 py-1.5 text-sm">
                    I&apos;ve followed this up
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
      {profile.role !== "admin" && <FeedbackNews userId={profile.id} />}
      {!!deletions && (
        <Link
          href="/mentor/people"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 hover:bg-amber-100"
        >
          <span>{deletions === 1 ? "1 request to delete an account" : `${deletions} requests to delete accounts`}</span>
          <span aria-hidden>→</span>
        </Link>
      )}
      {!!flagged && (
        <Link
          href="/mentor/flags"
          className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 hover:bg-amber-100"
        >
          <span>{flagged === 1 ? "1 question flag to check" : `${flagged} question flags to check`}</span>
          <span aria-hidden>→</span>
        </Link>
      )}
      <section className="mt-6">
        <h2 className="mb-3 text-lg font-semibold">{profile.role === "admin" ? "Every student" : "Your students"}</h2>
        {students.length > 0 ? (
          <StudentList students={students} href="/mentor" />
        ) : (
          <p className="text-zinc-600">No students yet.</p>
        )}
      </section>
      <h2 className="mt-8 text-lg font-semibold">Tools</h2>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
        <Link
          href="/mentor/flags"
          className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
        >
          Flagged questions
        </Link>
        <Link
          href="/mentor/ranking"
          className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
        >
          Student ranking
        </Link>
        <Link
          href="/mentor/notes"
          className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
        >
          Students&apos; notes
        </Link>
        <Link
          href="/mentor/explanations"
          className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
        >
          Students&apos; explanations
        </Link>
      </div>
      {profile.role === "admin" && (
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
          <Link
            href="/mentor/sources"
            className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
          >
            Source documents
          </Link>
          <Link
            href="/mentor/objectives"
            className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
          >
            Topics
          </Link>
          <Link
            href="/mentor/questions"
            className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
          >
            Question bank
          </Link>
          <Link
            href="/mentor/people"
            className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
          >
            Manage people
          </Link>
          {PUBLIC_PAGES_OPEN && (
            <Link
              href="/mentor/marketing"
              className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
            >
              Marketing
            </Link>
          )}
          <Link
            href="/mentor/ai-check"
            className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
          >
            AI check
          </Link>
          <Link
            href="/mentor/feedback"
            className="flex min-h-12 items-center justify-between gap-1 rounded-lg border border-zinc-300 px-3 font-medium sm:min-h-0 sm:px-4 sm:py-2"
          >
            Feedback board{waiting ? ` (${waiting} new)` : ""}
          </Link>
        </div>
      )}
    </SignedInShell>
  );
}
