import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { ensureDeck, loadQueue, questionForCard } from "@/lib/srs/service";
import { DAILY_CARD_LIMIT } from "@/lib/srs/config";
import { ReviewCard } from "./review-card";

// Daily review (CLAUDE.md 1 step 3): one card at a time, mixed across topics.
// No AI here: MCQ and numeric answers are marked by the app; written answers
// are self-rated after seeing the model answer.
export default async function ReviewPage() {
  const profile = await requireRole(["student"]);
  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  const queue = await loadQueue(admin, profile.id);
  const current = queue.cards[0] ? await questionForCard(admin, profile.id, queue.cards[0].id) : null;

  return (
    <SignedInShell profile={profile}>
      <Link href="/student" className="text-sm text-zinc-600">
        ← My topics
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">Daily review</h1>
      <p className="mt-1 text-sm text-zinc-600">
        Done today: {queue.doneToday}
        {queue.cards.length > 0 ? ` · ${queue.cards.length} to go` : ""} · up to {DAILY_CARD_LIMIT} cards a day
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
          <p className="font-semibold">{queue.doneToday > 0 ? "All done for today. Nice work!" : "Nothing to review right now."}</p>
          <p className="mt-1 text-sm">
            {queue.nextLaterToday
              ? `A card you missed comes back at ${new Date(queue.nextLaterToday).toLocaleTimeString("en-AU", {
                  timeZone: "Australia/Melbourne",
                  hour: "numeric",
                  minute: "2-digit",
                })}. Refresh this page then.`
              : queue.doneToday > 0
                ? "Come back tomorrow for the next set."
                : "Pass a topic's checkpoint quiz to add its questions to your daily review."}
          </p>
        </section>
      )}
    </SignedInShell>
  );
}
