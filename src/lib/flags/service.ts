// Server-only: loads flagged questions for the student who sent them and for mentors.
import type { MyFlag } from "@/components/my-question-flags";
import type { FlaggedQuestion } from "@/components/flagged-question";
import type { AttemptResult } from "@/lib/checkpoint/service";
import { showDate } from "@/lib/dates";
import { examLabel } from "@/lib/exam-label";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { FlagReason } from "./rules";

type Session = Awaited<ReturnType<typeof createClient>>;
const topicName = (o: unknown) => {
  const topic = o as { title: string | null; statement: string } | null;
  return topic?.title ?? topic?.statement ?? "";
};

// The student's own flags (their session). Students can't read the question bank, so the
// server adds the wording of these questions only: ones they've already been shown.
export async function loadMyFlags(supabase: Session, studentId: string): Promise<MyFlag[]> {
  const { data: flags } = await supabase
    .from("question_flags")
    .select("id, question_id, reason, note, status, reply, created_at")
    .eq("student_id", studentId)
    .order("created_at", { ascending: false })
    .limit(100);
  if (!flags?.length) return [];
  const { data: questions } = await createAdminClient()
    .from("questions")
    .select("id, stem, objectives(title, statement)")
    .in("id", flags.map((f) => f.question_id));
  const byId = new Map((questions ?? []).map((q) => [q.id, q]));
  return flags.map((f) => {
    const q = byId.get(f.question_id);
    return { ...f, stem: q?.stem ?? "", topic: topicName(q?.objectives) } as MyFlag;
  });
}

// Open flags for a mentor or admin, one entry per question, most-flagged first (RLS: linked students only).
export async function loadOpenFlags(supabase: Session): Promise<FlaggedQuestion[]> {
  const { data: flags, error } = await supabase
    .from("question_flags")
    .select("id, student_id, question_id, reason, note, place, created_at")
    .eq("status", "open")
    .order("created_at")
    .limit(200);
  if (error) throw new Error("Could not load the flagged questions.");
  if (flags.length === 0) return [];
  const questionIds = [...new Set(flags.map((f) => f.question_id as string))];
  const studentIds = [...new Set(flags.map((f) => f.student_id as string))];
  const [{ data: questions }, { data: people }, { data: attempts }] = await Promise.all([
    // Mentors can't read the question bank, so the server adds these questions only: ones
    // their linked students flagged (the flags above came through the mentor's own session).
    createAdminClient()
      .from("questions")
      .select("id, kind, context, stem, options, answer, source_ref, status, subjects(name), objectives(title, statement)")
      .in("id", questionIds),
    supabase.from("profiles").select("id, display_name").in("id", studentIds),
    // What they answered in a quiz, to judge "my answer should be right". Newest first.
    supabase
      .from("checkpoint_attempts")
      .select("student_id, results")
      .in("student_id", studentIds)
      .eq("status", "marked")
      .overlaps("question_ids", questionIds)
      .order("marked_at", { ascending: false })
      .limit(500),
  ]);
  const nameOf = new Map((people ?? []).map((p) => [p.id, p.display_name as string]));
  const answerOf = (studentId: string, questionId: string) => {
    for (const a of attempts ?? []) {
      if (a.student_id !== studentId) continue;
      const result = ((a.results ?? []) as AttemptResult[]).find((r) => r.question_id === questionId);
      if (result) return result.response;
    }
    return null;
  };

  return (questions ?? [])
    .map((q) => ({
      id: q.id as string,
      stem: q.stem as string,
      context: q.context as string | null,
      kind: q.kind as string,
      options: (q.options ?? null) as FlaggedQuestion["options"],
      answer: (q.answer ?? {}) as FlaggedQuestion["answer"],
      examLabel: examLabel(q.source_ref as string | null),
      subject: (q.subjects as unknown as { name: string } | null)?.name ?? "",
      topic: topicName(q.objectives),
      flags: flags
        .filter((f) => f.question_id === q.id)
        .map((f) => ({
          id: f.id as string,
          student: nameOf.get(f.student_id) ?? "A student",
          reason: f.reason as FlagReason,
          note: f.note as string | null,
          date: showDate(f.created_at),
          theirAnswer: answerOf(f.student_id, f.question_id),
        })),
    }))
    .sort((a, b) => b.flags.length - a.flags.length);
}
