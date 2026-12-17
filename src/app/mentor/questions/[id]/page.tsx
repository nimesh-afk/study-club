import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { SignedInShell } from "@/components/signed-in-shell";
import { changeQuestion } from "../actions";
import { QuestionForm, type QuestionFormValues } from "./question-form";
import { FigureUpload } from "./figure-upload";
import { removeFigure } from "./figure-actions";
import { QuestionFigure } from "@/components/question-figure";
import { areaLabeller } from "@/lib/areas";
import { FIGURE_BUCKET } from "@/lib/figures";

type Answer = {
  correct_option?: string;
  value?: number;
  unit?: string;
  tolerance_pct?: number;
  model_answer?: string;
  marking_points?: string[];
  ai_suggested?: boolean;
};

export default async function QuestionPage(props: PageProps<"/mentor/questions/[id]">) {
  const profile = await requireRole(["mentor", "admin"]);
  const { id } = await props.params;
  const supabase = await createClient();

  const { data: q } = await supabase
    .from("questions")
    .select(
      "id, subject_id, objective_id, source_ref, kind, context, stem, options, answer, marks, needs_figure, figure_page, figure_path, status, subjects(code, grouping_label), source_documents(title)",
    )
    .eq("id", id)
    .maybeSingle();
  if (!q) notFound();

  const { data: topics } = await supabase
    .from("objectives")
    .select("id, code, title, statement, unit, area_of_study")
    .eq("subject_id", q.subject_id)
    .neq("status", "retired")
    .order("sort_order");

  const subject = q.subjects as unknown as { code: string; grouping_label: string } | null;
  const subjectCode = subject?.code ?? "";
  const groupingLabel = subject?.grouping_label ?? "Area of study";
  const topic = (topics ?? []).find((t) => t.id === q.objective_id);
  const area = topic ? areaLabeller(topics ?? [], groupingLabel)(topic).full : null;
  const paper = (q.source_documents as unknown as { title: string } | null)?.title;
  const answer = (q.answer ?? {}) as Answer;
  const options = (q.options ?? []) as { label: string; text: string }[];
  const back = `/mentor/questions?subject=${subjectCode}&status=${q.status}`;
  // Mentors can read the private figures bucket with their own session.
  const figureUrl = q.figure_path
    ? ((await supabase.storage.from(FIGURE_BUCKET).createSignedUrl(q.figure_path, 600)).data?.signedUrl ?? null)
    : null;

  const values: QuestionFormValues = {
    id: q.id,
    kind: q.kind,
    context: q.context ?? "",
    stem: q.stem,
    options: options.map((o) => `${o.label}. ${o.text}`).join("\n"),
    correctOption: answer.correct_option ?? "",
    value: answer.value !== undefined ? String(answer.value) : "",
    unit: answer.unit ?? "",
    tolerancePct: String(answer.tolerance_pct ?? 2),
    modelAnswer: answer.model_answer ?? "",
    markingPoints: (answer.marking_points ?? []).join("\n"),
    marks: q.marks ? String(q.marks) : "",
    objectiveId: q.objective_id ?? "",
    needsFigure: q.needs_figure,
  };

  return (
    <SignedInShell profile={profile}>
      <Link href={back} className="text-sm text-zinc-600">
        ← Question bank
      </Link>
      <h1 className="mt-2 text-xl font-semibold">{q.source_ref ?? "Question"}</h1>
      <p className="mt-1 text-sm text-zinc-600">
        {paper} · status <strong>{q.status}</strong>
      </p>
      {area && <p className="mt-1 text-sm font-medium">{area}</p>}
      {answer.ai_suggested && (
        <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-900">
          The answer below was worked out by the AI, not taken from a marking guide. Check it
          carefully; saving this form marks it as checked.
        </p>
      )}
      <section className="mt-4 rounded-xl border border-zinc-200 p-4">
        <h2 className="font-semibold">Figure</h2>
        {q.needs_figure && !q.figure_path && (
          <p className="mt-2 rounded-lg bg-blue-50 p-3 text-sm text-blue-900">
            This question needs a figure{q.figure_page ? ` (on page ${q.figure_page} of the paper)` : ""}.
            Students won&apos;t get it until one is added.
          </p>
        )}
        {!q.needs_figure && !q.figure_path && (
          <p className="mt-1 text-sm text-zinc-600">
            No figure. Add one only if the question needs a diagram, graph, structure or table.
          </p>
        )}
        <QuestionFigure url={figureUrl} />
        <div className="mt-3">
          <FigureUpload questionId={q.id} hasFigure={!!q.figure_path} />
        </div>
        {q.figure_path && (
          <form action={removeFigure} className="mt-3">
            <input type="hidden" name="id" value={q.id} />
            <button className="rounded-lg border border-red-300 px-3 py-1.5 text-sm text-red-800">Remove figure</button>
          </form>
        )}
      </section>

      <section className="mt-6">
        <QuestionForm values={values} topics={topics ?? []} groupingLabel={groupingLabel} />
      </section>

      <section className="mt-8 flex flex-wrap gap-3 border-t border-zinc-200 pt-6">
        {q.status === "draft" && q.objective_id && (
          <form action={changeQuestion}>
            <input type="hidden" name="id" value={q.id} />
            <input type="hidden" name="action" value="approve" />
            <button className="rounded-lg bg-green-700 px-4 py-2.5 font-medium text-white">Approve</button>
          </form>
        )}
        {q.status === "draft" && (
          <form action={changeQuestion}>
            <input type="hidden" name="id" value={q.id} />
            <input type="hidden" name="action" value="delete" />
            <input type="hidden" name="back" value={back} />
            <button className="rounded-lg border border-red-300 px-4 py-2.5 font-medium text-red-800">
              Delete draft
            </button>
          </form>
        )}
        {q.status === "approved" && (
          <form action={changeQuestion}>
            <input type="hidden" name="id" value={q.id} />
            <input type="hidden" name="action" value="retire" />
            <button className="rounded-lg border border-zinc-300 px-4 py-2.5 font-medium">
              Retire (students stop getting it)
            </button>
          </form>
        )}
      </section>
    </SignedInShell>
  );
}
