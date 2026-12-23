import Link from "next/link";
import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { PartsMap } from "@/components/parts-map";
import { loadPartsMap } from "@/lib/parts/service";
import { loadStudentAnswers } from "@/lib/progress/service";
import { ensureDeck, loadPartPractice } from "@/lib/srs/service";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// The student's parts map for one subject (?subject=<id>, &part=<id> to pick a square).
export default async function StudentPartsPage(props: PageProps<"/student/parts">) {
  const profile = await requireRole(["student"]);
  const { subject: subjectId, part } = await props.searchParams;
  if (typeof subjectId !== "string" || !UUID.test(subjectId)) notFound();
  const supabase = await createClient();
  // RLS: only a subject this student is enrolled in.
  const { data: subject } = await supabase.from("subjects").select("id, name").eq("id", subjectId).maybeSingle();
  if (!subject) notFound();

  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  const answers = await loadStudentAnswers(admin, profile.id);
  const topics = await loadPartsMap(admin, subject.id, answers.answers);
  if (topics.length === 0) notFound();
  const selectedId = typeof part === "string" && topics.some((t) => t.parts.some((p) => p.id === part)) ? part : null;
  const practice = selectedId ? await loadPartPractice(admin, profile.id, selectedId) : null;

  return (
    <SignedInShell profile={profile}>
      <Link href="/student" className="text-sm text-zinc-600">
        ← My topics
      </Link>
      <p className="mt-2 text-sm text-zinc-600">{subject.name}</p>
      <h1 className="text-2xl font-semibold">Parts map</h1>
      <p className="mt-1 text-zinc-600">
        Each topic is split into small parts. Tap a square to see how you&apos;re going on it, and practise the ones that need
        work.
      </p>
      <PartsMap
        topics={topics}
        selectedId={selectedId}
        hrefFor={(id) => `/student/parts?subject=${subject.id}&part=${id}`}
        practiceHref={(p) => (practice && practice.part.id === p.id && practice.cards.length > 0 ? `/student/review?part=${p.id}` : null)}
      />
    </SignedInShell>
  );
}
