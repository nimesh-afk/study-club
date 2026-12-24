import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { SignedInShell } from "@/components/signed-in-shell";
import { ReviewLinks, questionCount, sessionLink } from "@/components/review-links";
import { ensureDeck, loadPartPractice, loadQueues, questionForCard } from "@/lib/srs/service";
import { practiceLeft } from "@/lib/parts/rules";
import { reviewSession } from "@/lib/srs/queue";
import { SESSION_SIZE, TIME_ZONE } from "@/lib/srs/config";
import { TIER_RULES } from "@/lib/tiers";
import { ReviewCard } from "./review-card";
import { BackLink } from "@/components/back-link";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// An AI check can take up to a minute.
export const maxDuration = 60;

// Daily review (CLAUDE.md 1 step 3): one subject at a time (?subject=CHEM34),
// in sessions of SESSION_SIZE questions, one card at a time, mixed across the
// subject's topics. Without a subject it
// asks which one. MCQ and numeric answers are marked by the app;
// written answers are self-rated after seeing the model answer, with an AI check first
// if the student asks for one.
export default async function ReviewPage(props: PageProps<"/student/review">) {
  const profile = await requireRole(["student"]);
  const aiCheck = TIER_RULES[profile.tier].aiReview;
  const { subject: wanted, after, part } = await props.searchParams;
  const supabase = await createClient();
  const admin = createAdminClient();
  await ensureDeck(admin, profile.id);
  if (typeof part === "string" && UUID.test(part)) {
    return <PartPracticePage profileId={profile.id} part={part} after={typeof after === "string" ? Number(after) : null} />;
  }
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
        <BackLink href="/student">My topics</BackLink>
        <h1 className="mb-4 text-2xl font-semibold">Daily review</h1>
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

  const done = queue.answersToday;
  const ready = queue.cards.length;
  const session = reviewSession(done, ready, typeof after === "string" ? Number(after) : null);
  const current = session.left > 0 ? await questionForCard(admin, profile.id, queue.cards[0].id) : null;
  const others = subjects.filter((s) => s.id !== subject.id && (queues.get(s.id)?.cards.length ?? 0) > 0);

  return (
    <SignedInShell profile={profile} focus={current ? { href: "/student", label: "My topics" } : undefined}>
      {!current && <BackLink href="/student">My topics</BackLink>}
      <p className="text-sm text-zinc-600">{subject.name}</p>
      <h1 className="text-xl font-semibold sm:text-2xl">Daily review</h1>
      <p className="mt-1 text-sm text-zinc-600">
        {session.left > 0 ? `${session.left} to go in this session · ` : ""}
        {done} done today
      </p>

      {current ? (
        <div className="mt-4 sm:mt-6">
          {/* key: a fresh card each time, so nothing from the last answer stays on screen. */}
          <ReviewCard key={`${current.cardId}-${current.reps}`} question={current} subjectCode={subject.code} aiCheck={aiCheck} />
          <HowItIsMarked aiCheck={aiCheck} />
        </div>
      ) : (
        <section className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4">
          <p className="font-semibold">
            {session.finished
              ? `Session done: ${questionCount(SESSION_SIZE)}. Nice work!`
              : done > 0
                ? "All done for now. Nice work!"
                : "Nothing to review right now."}
          </p>
          {ready > 0 ? (
            <>
              <p className="mt-1 text-sm">You can stop here, or keep going if you feel like it.</p>
              <Link
                href={sessionLink(subject.code, done)}
                className="mt-3 flex min-h-12 items-center justify-center rounded-lg bg-zinc-900 px-4 font-medium text-white sm:inline-flex"
              >
                Start another session
              </Link>
            </>
          ) : (
            <p className="mt-1 text-sm">
              {queue.nextLaterToday
                ? `The next question comes back at ${new Date(queue.nextLaterToday).toLocaleTimeString("en-AU", {
                    timeZone: TIME_ZONE,
                    hour: "numeric",
                    minute: "2-digit",
                  })}. Refresh this page then.`
                : done > 0
                  ? "There's nothing else ready in this subject today. Come back tomorrow."
                  : "Pass a topic's checkpoint quiz to add its questions to your daily review."}
            </p>
          )}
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

// Practising one part of a topic, from the parts map (?part=<id>). The student's own cards for
// that part's questions, in sessions like daily review; every answer schedules the card.
async function PartPracticePage({ profileId, part, after }: { profileId: string; part: string; after: number | null }) {
  const profile = await requireRole(["student"]);
  const aiCheck = TIER_RULES[profile.tier].aiReview;
  const admin = createAdminClient();
  const practice = await loadPartPractice(admin, profileId, part);
  const back = practice ? `/student/parts?subject=${practice.subject.id}&part=${practice.part.id}` : "/student";
  const session = practice ? practiceLeft(practice.answersToday, practice.cards.length, SESSION_SIZE, after) : null;
  const current = practice && session && session.left > 0 ? await questionForCard(admin, profileId, practice.cards[0].id) : null;

  return (
    <SignedInShell profile={profile} focus={{ href: back, label: "Parts map" }}>
      {practice && session ? (
        <>
          <p className="mt-2 text-sm text-zinc-600">{practice.subject.name}</p>
          <h1 className="text-xl font-semibold sm:text-2xl">Practise: {practice.part.title}</h1>
          <p className="mt-1 text-sm text-zinc-600">{practice.part.description}</p>
          <p className="mt-1 text-sm text-zinc-600">
            {session.left > 0 ? `${session.left} to go · ` : ""}
            {practice.answersToday} answered on this part today. Answers here count in your daily review too.
          </p>
          {current ? (
            <div className="mt-4 sm:mt-6">
              <ReviewCard key={`${current.cardId}-${current.reps}`} question={current} subjectCode={practice.subject.code} aiCheck={aiCheck} />
              <HowItIsMarked aiCheck={aiCheck} />
            </div>
          ) : (
            <section className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4">
              <p className="font-semibold">
                {session.finished ? `Practice done: ${questionCount(SESSION_SIZE)}. Nice work!` : "That's every question on this part for now."}
              </p>
              {practice.cards.length > 0 ? (
                <Link
                  href={`/student/review?part=${practice.part.id}&after=${practice.answersToday}`}
                  className="mt-3 flex min-h-12 items-center justify-center rounded-lg bg-zinc-900 px-4 font-medium text-white sm:inline-flex"
                >
                  Practise some more
                </Link>
              ) : (
                <p className="mt-1 text-sm">
                  {practice.answersToday > 0
                    ? "Questions you got right come back in your daily review. Missed ones come back here in 10 minutes."
                    : "Pass this topic's quiz to add its questions, then you can practise them here."}
                </p>
              )}
              <Link href={back} className="mt-2 flex min-h-11 items-center text-sm underline">
                Back to the parts map
              </Link>
            </section>
          )}
        </>
      ) : (
        <p className="mt-4 text-zinc-600">That part isn&apos;t available.</p>
      )}
    </SignedInShell>
  );
}

// Under the question, not above it, so the question comes first on a phone.
function HowItIsMarked({ aiCheck }: { aiCheck: boolean }) {
  return (
    <p className="mt-4 text-sm text-zinc-600">
      The app marks multiple-choice and number answers. You mark your own written answers
      {aiCheck ? ", and an AI (not a person) can check them first" : ""}.
    </p>
  );
}
