import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { ExplanationResult } from "@/components/explanation-result";
import { EXPLANATION_COLUMNS, deleteOldExplanationText, type ExplanationRow } from "@/lib/explain/service";
import { EXPLAIN_TEXT_DAYS } from "@/lib/explain/rules";
import { reached, type Stage } from "@/lib/progress/stages";
import { TIER_RULES } from "@/lib/tiers";
import { ExplainForm } from "./explain-form";

// The AI check can take up to a minute.
export const maxDuration = 60;

// "Teach this topic": the Feynman step, in writing (docs/FEYNMAN.md, part 1).
export default async function ExplainPage(props: PageProps<"/student/topics/[id]/explain">) {
  const profile = await requireRole(["student"]);
  const { id } = await props.params;
  if (!TIER_RULES[profile.tier].teach) redirect(`/student/topics/${id}`);
  const { try: tryId, care } = await props.searchParams;
  const supabase = await createClient();

  // Student session (RLS): approved topic, own progress, own explanations.
  const { data: topic } = await supabase
    .from("objectives")
    .select("id, title, statement")
    .eq("id", id)
    .eq("status", "approved")
    .maybeSingle();
  if (!topic) notFound();
  const { data: progress } = await supabase
    .from("topic_progress")
    .select("stage")
    .eq("student_id", profile.id)
    .eq("objective_id", id)
    .maybeSingle();
  const stage = (progress?.stage ?? "locked") as Stage;
  // Just after a try, show its result whatever has happened to the stage.
  if (!reached(stage, "secure") && !tryId) redirect(`/student/topics/${id}`);

  await deleteOldExplanationText(createAdminClient());
  const { data: rows } = await supabase
    .from("explanations")
    .select(EXPLANATION_COLUMNS)
    .eq("student_id", profile.id)
    .eq("objective_id", id)
    .order("created_at", { ascending: false })
    .limit(10);
  const tries = (rows ?? []) as ExplanationRow[];
  const shown = tries.find((t) => t.id === tryId);
  const title = topic.title ?? topic.statement;

  return (
    <SignedInShell profile={profile}>
      <Link href={`/student/topics/${id}`} className="text-sm text-zinc-600">
        ← {title}
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Teach this topic</h1>

      {care && (
        <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
          <p className="font-medium">Is everything OK?</p>
          <p className="mt-1">
            If something is worrying you, please talk to a parent, a mentor or another adult you
            trust. You can also call Kids Helpline on 1800 55 1800 (free, any time) or Lifeline on
            13 11 14. In an emergency, call 000.
          </p>
        </section>
      )}

      {/* With a concern, the help above comes first: no "not yet" under it. */}
      {shown && (shown.passed || !care) && (
        <section
          className={`mt-6 rounded-xl border p-4 ${shown.passed ? "border-green-200 bg-green-50" : "border-amber-200 bg-amber-50"}`}
        >
          <h2 className="mb-2 text-lg font-semibold">{shown.passed ? "Explained!" : "Not yet: here's what to work on"}</h2>
          {!care && <ExplanationResult row={shown} />}
        </section>
      )}

      <section className="mt-6">
        <p>
          Explain <strong>{title}</strong> to a Year 10 student, in your own words. Cover the main
          ideas and say why, not only what.
        </p>
        <p className="mt-2 mb-4 text-sm text-zinc-600">
          Type, or use the microphone on your keyboard. Your explanation is checked by an AI, not a
          person, and you can try again straight away. Your mentors can read it, and the text is
          deleted after {EXPLAIN_TEXT_DAYS} days. Please leave out names and anything personal.
        </p>
        <ExplainForm key={shown?.id ?? "new"} topicId={id} start={shown && !shown.passed && !care ? (shown.body ?? "") : ""} />
      </section>
    </SignedInShell>
  );
}
