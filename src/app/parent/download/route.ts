import { requireRole } from "@/lib/auth";
import { showDate } from "@/lib/dates";
import { loadDashboards } from "@/lib/progress/dashboards";
import { melbourneDate } from "@/lib/progress/plan";
import { loadStudentAnswers } from "@/lib/progress/service";
import { STAGE_LABEL } from "@/lib/progress/stages";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { TIER_RULES, type Tier } from "@/lib/tiers";
import { summaryHtml } from "@/lib/your-data/summary";

export const dynamic = "force-dynamic";

// A parent downloads what they may see about their child, as one page they can keep.
export async function GET(request: Request) {
  await requireRole(["parent"]);
  const id = new URL(request.url).searchParams.get("student");
  // Only children linked to this parent are ever loaded (RLS).
  const student = (await loadDashboards()).find((s) => s.id === id);
  if (!student) return new Response("Not found", { status: 404 });

  const supabase = await createClient();
  const [{ data: account }, { data: progress }, { reviews }] = await Promise.all([
    supabase.from("profiles").select("tier, created_at, guardian_consent_at, self_agreed_at").eq("id", student.id).maybeSingle(),
    supabase.from("topic_progress").select("objective_id, checkpoint_passed_at").eq("student_id", student.id),
    loadStudentAnswers(createAdminClient(), student.id),
  ]);
  if (!account) return new Response("Not found", { status: 404 });
  const passedAt = new Map(
    (progress ?? []).flatMap((p) => (p.checkpoint_passed_at ? [[p.objective_id as string, p.checkpoint_passed_at as string]] : [])),
  );
  // Like the dashboard: a quiz that wasn't passed isn't mentioned.
  const days = new Set([...reviews.map((r) => r.at), ...passedAt.values()].map((at) => melbourneDate(new Date(at))));

  const html = summaryHtml({
    name: student.name,
    yearLevel: student.yearLevel,
    plan: TIER_RULES[account.tier as Tier].label,
    addedOn: showDate(account.created_at),
    selfAgreedOn: account.self_agreed_at ? showDate(account.self_agreed_at) : null,
    consentOn: account.guardian_consent_at ? showDate(account.guardian_consent_at) : null,
    madeOn: showDate(new Date().toISOString()),
    reviewQuestions: reviews.length,
    studyDays: days.size,
    subjects: student.overview.subjects.map(({ subject, topics }) => ({
      name: subject.name,
      topics: topics.map((t) => {
        const score = student.scores.get(t.id);
        const passed = passedAt.get(t.id);
        return {
          title: t.title ?? t.statement,
          stage: STAGE_LABEL[student.stages.get(t.id) ?? "locked"],
          tried: score?.tried ?? 0,
          right: score?.right ?? 0,
          passedOn: passed ? showDate(passed) : null,
        };
      }),
    })),
  });
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      // No name in the file name: it can show up in shared folders.
      "Content-Disposition": 'attachment; filename="study-club-progress.html"',
      "Cache-Control": "private, no-store",
    },
  });
}
