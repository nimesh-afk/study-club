import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { ProgressDashboard } from "@/components/progress-dashboard";
import { loadTopicScores } from "@/lib/progress/service";
import type { Stage } from "@/lib/progress/stages";

// The student's own progress dashboard. Parents see the same one at /parent.
export default async function StudentProgressPage() {
  const profile = await requireRole(["student"]);
  const supabase = await createClient();
  const [{ data: subjects }, { data: topics }, { data: progress }, scores] = await Promise.all([
    supabase.from("subjects").select("id, name, grouping_label").order("name"),
    supabase
      .from("objectives")
      .select("id, subject_id, title, statement, unit, area_of_study")
      .eq("status", "approved")
      .order("sort_order"),
    supabase.from("topic_progress").select("objective_id, stage").eq("student_id", profile.id),
    loadTopicScores(createAdminClient(), profile.id),
  ]);
  const stages = new Map((progress ?? []).map((p) => [p.objective_id, p.stage as Stage]));

  return (
    <SignedInShell profile={profile}>
      <Link href="/student" className="text-sm text-zinc-600">
        ← My topics
      </Link>
      <h1 className="mt-2 mb-6 text-2xl font-semibold">My progress</h1>
      <ProgressDashboard
        subjects={subjects ?? []}
        topics={topics ?? []}
        stageOf={(id) => stages.get(id) ?? "locked"}
        scores={scores}
      />
    </SignedInShell>
  );
}
