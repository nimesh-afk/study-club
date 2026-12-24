import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { PartsMap } from "@/components/parts-map";
import { loadPartsMap } from "@/lib/parts/service";
import { loadStudentAnswers } from "@/lib/progress/service";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A student's parts map, for their linked parents and mentors, and admins
// (?student=<id>&subject=<id>, &part=<id> to pick a square). Scores only, never answers.
export default async function ProgressPartsPage(props: PageProps<"/progress/parts">) {
  const profile = await requireRole(["parent", "mentor", "admin"]);
  const { student: studentId, subject: subjectId, part } = await props.searchParams;
  if (typeof studentId !== "string" || !UUID.test(studentId) || typeof subjectId !== "string" || !UUID.test(subjectId))
    notFound();
  const supabase = await createClient();
  // RLS decides who: a parent's children, a mentor's students, or everyone for an admin.
  const [{ data: student }, { data: enrolled }, { data: subject }] = await Promise.all([
    supabase.from("profiles").select("id, display_name").eq("id", studentId).eq("role", "student").maybeSingle(),
    supabase.from("student_subjects").select("subject_id").eq("student_id", studentId).eq("subject_id", subjectId).maybeSingle(),
    supabase.from("subjects").select("id, name").eq("id", subjectId).maybeSingle(),
  ]);
  if (!student || !enrolled || !subject) notFound();

  // The admin client only for this student, who RLS has just shown the person may see.
  const admin = createAdminClient();
  const answers = await loadStudentAnswers(admin, student.id);
  const topics = await loadPartsMap(admin, subject.id, answers.answers);
  if (topics.length === 0) notFound();
  const selectedId = typeof part === "string" && topics.some((t) => t.parts.some((p) => p.id === part)) ? part : null;
  const back = profile.role === "parent" ? `/parent?student=${student.id}` : `/mentor?student=${student.id}`;

  return (
    <SignedInShell profile={profile}>
      <Link href={back} className="text-sm text-zinc-600">
        ← {student.display_name}
      </Link>
      <p className="mt-2 text-sm text-zinc-600">
        {student.display_name} · {subject.name}
      </p>
      <h1 className="text-2xl font-semibold">Parts map</h1>
      <p className="mt-1 text-zinc-600">
        Each topic is split into small parts. Tap a square to see what it covers. Red squares are good ones to ask{" "}
        {student.display_name} to explain to you.
      </p>
      <PartsMap topics={topics} selectedId={selectedId} hrefFor={(id) => `/progress/parts?student=${student.id}&subject=${subject.id}&part=${id}`} />
    </SignedInShell>
  );
}
