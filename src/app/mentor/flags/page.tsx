import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { FlaggedQuestionCard } from "@/components/flagged-question";
import { SignedInShell } from "@/components/signed-in-shell";
import { loadOpenFlags } from "@/lib/flags/service";
import { createClient } from "@/lib/supabase/server";

// Questions students flagged, for their mentors (and the admin) to decide on.
export default async function FlaggedQuestionsPage() {
  const profile = await requireRole(["mentor", "admin"]);
  const questions = await loadOpenFlags(await createClient());
  return (
    <SignedInShell profile={profile}>
      <Link href="/mentor" className="text-sm text-zinc-600">
        ← Mentor area
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Flagged questions</h1>
      <p className="mt-1 mb-6 text-zinc-600">
        Edit or retire the question first if it needs it, then record what you decided. The student sees your decision and
        reply. Scores already given don&apos;t change.
      </p>
      {questions.length > 0 ? (
        <ul className="flex flex-col gap-4">
          {questions.map((q) => (
            <FlaggedQuestionCard key={q.id} question={q} />
          ))}
        </ul>
      ) : (
        <p className="text-zinc-600">No flagged questions.</p>
      )}
    </SignedInShell>
  );
}
