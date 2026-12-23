// Server-only: loads the dashboard for every student the signed-in person may see.
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import type { DashboardStudent } from "@/components/student-dashboard";
import { refreshDeckStages } from "@/lib/srs/service";
import { studentOverview } from "./overview";
import { loadStudentAnswers } from "./service";
import { subjectsWithParts } from "@/lib/parts/service";
import type { Stage } from "./stages";

export async function loadDashboards(): Promise<DashboardStudent[]> {
  const supabase = await createClient();
  // RLS decides who: a parent's children, a mentor's students, or everyone for an admin.
  const { data: students, error } = await supabase
    .from("profiles")
    .select("id, display_name, year_level")
    .eq("role", "student")
    .order("display_name");
  if (error) throw new Error("Could not load the students.");
  const ids = students.map((s) => s.id as string);
  if (ids.length === 0) return [];

  // The admin client is only used for the students found above.
  const admin = createAdminClient();
  const now = new Date();
  await Promise.all(ids.map((id) => refreshDeckStages(admin, id, now)));
  const [{ data: subjects }, { data: topics }, { data: enrolments }, details, partsSubjects] = await Promise.all([
    supabase.from("subjects").select("id, code, name, grouping_label").order("name"),
    supabase
      .from("objectives")
      .select("id, subject_id, title, statement, unit, area_of_study, locked, sort_order")
      .eq("status", "approved")
      .order("sort_order"),
    supabase.from("student_subjects").select("student_id, subject_id").in("student_id", ids),
    Promise.all(
      ids.map(async (id) => ({
        answers: await loadStudentAnswers(admin, id),
        // One student at a time, so it can't reach Supabase's 1,000-row limit.
        progress: (await supabase.from("topic_progress").select("objective_id, stage, checkpoint_passed_at").eq("student_id", id)).data ?? [],
      })),
    ),
    subjectsWithParts(admin),
  ]);

  return students.map((s, i) => {
    const { answers, progress } = details[i];
    const stages = new Map(progress.map((p) => [p.objective_id as string, p.stage as Stage]));
    return {
      id: s.id,
      name: s.display_name,
      yearLevel: s.year_level,
      stages,
      scores: answers.scores,
      partsSubjects,
      overview: studentOverview(
        {
          subjects: (subjects ?? []).filter((x) => (enrolments ?? []).some((e) => e.student_id === s.id && e.subject_id === x.id)),
          topics: topics ?? [],
          stages,
          scores: answers.scores,
          reviews: answers.reviews,
          // Not answers.quizzes: parents are told about quizzes passed, not every try (privacy page).
          passes: progress.flatMap((p) => (p.checkpoint_passed_at ? [{ topicId: p.objective_id, at: p.checkpoint_passed_at }] : [])),
        },
        now,
      ),
    };
  });
}
