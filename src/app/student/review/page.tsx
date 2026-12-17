import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { ReviewLinks, questionCount } from "@/components/review-links";
import { ensureDeck, loadQueues, questionForCard } from "@/lib/srs/service";
import { DAILY_CARD_LIMIT, DAILY_NEW_LIMIT, TIME_ZONE } from "@/lib/srs/config";
import { ReviewCard } from "./review-card";

// Daily review (CLAUDE.md 1 step 3): one subject at a time (?subject=CHEM34),
// one card at a time, mixed across the subject's topics. Without a subject it
// asks which one. No AI here: MCQ and numeric answers are marked by the app;
// written answers are self-rated after seeing the model answer.
export default async function ReviewPage(props: PageProps<"/student/review">) {
  const profile = await requireRole(["student"]);
  const { subject: wanted } = await props.searchParams;
  const supabase = await createClient();
  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  const [{ data }, queues] = await Promise.all([
    supabase.from("subjects").select("id, code, name").order("name"),
    loadQueues(admin, profile.id),
  ]);
  const subjects = (data ?? []).filter((s) => queues.has(s.id));
  const subject = subjects.find((s) => s.code === wanted);
  const queue = subject && queues.get(subject.id);

  if (!subject || !queue) {
    return (
      <SignedInShell profile={profile}>
        <Link href="/student" className="text-sm text-zinc-600">
          ← My topics
        </Link>
        <h1 className="mt-2 mb-4 text-2xl font-semibold">Daily review</h1>
        {subjects.length > 0 ? (
          <>
            <p className="mb-3 text-zinc-600">Which subject?</p>
            <ReviewLinks subjects={subjects} queues={queues} />
          </>
        ) : (
          <p className="text-zinc-600">Nothing to review yet. Your first checkpoint quiz adds questions here.</p>
        )}
      </SignedInShell>
    );
  }

  const current = queue.cards[0] ? await questionForCard(admin, profile.id, queue.cards[0].id) : null;
  const others = subjects.filter((s) => s.id !== subject.id && (queues.get(s.id)?.cards.length ?? 0) > 0);

  return (
    <SignedInShell profile={profile}>
      <Link href="/student" className="text-sm text-zinc-600">
        ← My topics
      </Link>
      <p className="mt-2 text-sm text-zinc-600">{subject.name}</p>
      <h1 className="text-2xl font-semibold">Daily review</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Done today: {queue.doneToday}
        {queue.cards.length > 0 ? ` · ${queue.cards.length} to go` : ""} · up to {DAILY_CARD_LIMIT} questions a day in
        each subject, {DAILY_NEW_LIMIT} of them new
      </p>
      <p className="mt-1 text-sm text-zinc-600">
        No AI here: the app marks multiple-choice and number answers, and you mark your own written answers.
      </p>

      {current ? (
        <div className="mt-6">
          {/* key: a fresh card each time, so nothing from the last answer stays on screen. */}
          <ReviewCard key={`${current.cardId}-${current.reps}`} question={current} />
        </div>
      ) : (
        <section className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="font-semibold">
            {queue.doneToday > 0 ? `All done in this subject for now: ${questionCount(queue.doneToday)}. Nice work!` : "Nothing to review right now."}
          </p>
          <p className="mt-1 text-sm">
            {queue.nextLaterToday
              ? `A card you missed comes back at ${new Date(queue.nextLaterToday).toLocaleTimeString("en-AU", {
                  timeZone: TIME_ZONE,
                  hour: "numeric",
                  minute: "2-digit",
                })}. Refresh this page then.`
              : queue.doneToday > 0
                ? "Come back tomorrow for the next set."
                : "Pass a topic's checkpoint quiz to add its questions to your daily review."}
          </p>
        </section>
      )}

      {!current && others.length > 0 && (
        <section className="mt-6">
          <h2 className="mb-2 font-semibold">Ready in other subjects</h2>
          <ReviewLinks subjects={others} queues={queues} />
        </section>
      )}
    </SignedInShell>
  );
}
