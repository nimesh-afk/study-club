import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { showDateTime } from "@/lib/dates";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { SignedInShell } from "@/components/signed-in-shell";
import { ExplanationResult } from "@/components/explanation-result";
import { EXPLANATION_COLUMNS, deleteOldExplanationText, type ExplanationRow } from "@/lib/explain/service";
import { EXPLAIN_TEXT_DAYS } from "@/lib/explain/rules";

type Row = ExplanationRow & {
  student_id: string;
  objectives: { title: string | null; statement: string } | null;
};

export default async function MentorExplanationsPage() {
  const profile = await requireRole(["mentor", "admin"]);
  const supabase = await createClient();
  await deleteOldExplanationText(createAdminClient());

  // RLS: linked mentors and admins only.
  const { data } = await supabase
    .from("explanations")
    .select(`${EXPLANATION_COLUMNS}, student_id, objectives(title, statement)`)
    .order("created_at", { ascending: false })
    .limit(30);
  const rows = (data ?? []) as unknown as Row[];
  const studentIds = [...new Set(rows.map((r) => r.student_id))];
  const { data: people } = studentIds.length
    ? await supabase.from("profiles").select("id, display_name").in("id", studentIds)
    : { data: [] };
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.display_name]));

  return (
    <SignedInShell profile={profile}>
      <Link href="/mentor" className="text-sm text-zinc-600">
        ← Mentor area
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Students&apos; explanations</h1>
      <p className="mt-1 text-zinc-600">
        Students explain topics they know well, and the AI compares the explanation with the key
        points. The text is deleted after {EXPLAIN_TEXT_DAYS} days; the result stays.
      </p>
      <ul className="mt-6 flex flex-col gap-4">
        {rows.length === 0 && <li className="text-zinc-600">No explanations yet.</li>}
        {rows.map((r) => (
          <li key={r.id} className="rounded-xl border border-zinc-200 p-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-medium">{nameOf.get(r.student_id) ?? "Student"}</span>
              <span className="text-zinc-600">· {r.objectives?.title ?? r.objectives?.statement}</span>
              <span
                className={`rounded px-2 py-0.5 text-xs font-medium ${r.passed ? "bg-green-100 text-green-900" : "bg-amber-100 text-amber-900"}`}
              >
                {r.passed ? "Explained" : r.key_points ? "Not yet" : "Not checked by the AI"}
              </span>
              <span className="text-sm text-zinc-500">{showDateTime(r.created_at)}</span>
            </div>
            <p className="my-3 whitespace-pre-line text-sm">
              {r.body ?? <span className="text-zinc-500">Text deleted.</span>}
            </p>
            <ExplanationResult row={r} />
          </li>
        ))}
      </ul>
    </SignedInShell>
  );
}
