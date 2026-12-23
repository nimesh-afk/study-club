// Server-only: the parts map for one student and subject. Which question tests which part is
// admin-only (like the questions), so it's read with the admin client and only scores leave
// the server. The caller must have checked that the person may see this student.
import { createAdminClient } from "@/lib/supabase/admin";
import { allRows } from "@/lib/supabase/all-rows";
import type { AnswerRecord } from "@/lib/progress/scores";
import { partLevel, partScores, type PartLevel, type PartScore } from "./rules";

type Admin = ReturnType<typeof createAdminClient>;

export type MapPart = { id: string; code: string; title: string; description: string; score: PartScore; level: PartLevel };
export type MapTopic = { id: string; code: string; title: string; parts: MapPart[] };

type PartRow = { id: string; objective_id: string; code: string; title: string; description: string; sort_order: number };

// The subjects that have a parts map (approved parts on approved topics). Empty if the
// parts tables aren't there yet, so pages still open without them.
export async function subjectsWithParts(admin: Admin): Promise<Set<string>> {
  const { data, error } = await admin
    .from("topic_parts")
    .select("objectives!inner(subject_id, status)")
    .eq("status", "approved")
    .eq("objectives.status", "approved");
  if (error || !data) return new Set();
  return new Set(data.map((r) => (r.objectives as unknown as { subject_id: string }).subject_id));
}

export async function loadPartsMap(admin: Admin, subjectId: string, answers: AnswerRecord[]): Promise<MapTopic[]> {
  const { data: topics, error } = await admin
    .from("objectives")
    .select("id, code, title, statement, sort_order")
    .eq("subject_id", subjectId)
    .eq("status", "approved")
    .order("sort_order");
  if (error || !topics) return [];
  const topicIds = topics.map((t) => t.id as string);
  const { data: parts, error: partsError } = await admin
    .from("topic_parts")
    .select("id, objective_id, code, title, description, sort_order")
    .in("objective_id", topicIds)
    .eq("status", "approved")
    .order("sort_order");
  if (partsError || !parts || parts.length === 0) return [];
  const partIds = new Set(parts.map((p) => p.id as string));

  // Which parts each question tests: only this subject's parts are kept.
  const tags = await allRows<{ question_id: string; part_id: string }>((from, to) =>
    admin
      .from("question_parts")
      .select("question_id, part_id, topic_parts!inner(objective_id)")
      .in("topic_parts.objective_id", topicIds)
      .order("question_id")
      .order("part_id")
      .range(from, to),
  );
  const partsOf = new Map<string, string[]>();
  for (const t of tags) if (partIds.has(t.part_id)) partsOf.set(t.question_id, [...(partsOf.get(t.question_id) ?? []), t.part_id]);
  const scores = partScores(answers, partsOf);

  return topics
    .map((t) => ({
      id: t.id as string,
      code: t.code as string,
      title: (t.title as string | null) ?? (t.statement as string),
      parts: (parts as PartRow[])
        .filter((p) => p.objective_id === t.id)
        .map((p) => {
          const score = scores.get(p.id) ?? { tried: 0, right: 0 };
          return { id: p.id, code: p.code, title: p.title, description: p.description, score, level: partLevel(score) };
        }),
    }))
    .filter((t) => t.parts.length > 0);
}
