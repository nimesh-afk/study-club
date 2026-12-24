// "Start daily review" buttons: one for each subject the student has cards in.
import Link from "next/link";
import { todayTarget } from "@/lib/progress/plan";
import { STATE_NEW, reviewSession, type DailyQueue } from "@/lib/srs/queue";

export type ReviewSubject = { id: string; code: string; name: string };

export const questionCount = (n: number) => `${n} question${n === 1 ? "" : "s"}`;

// Starts (or carries on) a session. `after` starts the next one once a session is finished.
export const sessionLink = (code: string, answersToday: number) =>
  `/student/review?subject=${code}&after=${answersToday}`;

// Today's part of the year plan, e.g. "Left today: 6 new and 28 to review".
function targetText(queue: DailyQueue, questions: number): string | null {
  const newReady = queue.cards.filter((c) => c.state === STATE_NEW).length;
  const { started, newToday } = queue;
  const target = todayTarget({ questions, started, newToday, newReady, dueReady: queue.cards.length - newReady }, new Date());
  if (!target) return null;
  const { newLeft, reviewLeft, moreAfterQuiz } = target;
  const quiz = moreAfterQuiz ? " Pass your next topic's quiz to get more new questions." : "";
  if (newLeft + reviewLeft === 0) return quiz ? quiz.trim() : "Today's target is done.";
  const parts = [newLeft > 0 ? `${newLeft} new` : "", reviewLeft > 0 ? `${reviewLeft} to review` : ""].filter(Boolean);
  return `Left today: ${parts.join(" and ")}.${quiz}`;
}

// One subject's button. `questions` (how many the subject has) adds today's target under it.
export function ReviewLink({
  subject,
  queue,
  title = subject.name,
  questions,
}: {
  subject: ReviewSubject;
  queue: DailyQueue;
  title?: string;
  questions?: number;
}) {
  const done = queue.answersToday;
  const { left } = reviewSession(done, queue.cards.length, done);
  const doneText = done > 0 ? ` · ${done} done today` : "";
  const halfway = !reviewSession(done, 0).finished && done > 0;
  const target = questions === undefined ? null : targetText(queue, questions);
  return (
    <div>
      <Link
        href={sessionLink(subject.code, done)}
        className={`flex items-center justify-between gap-3 rounded-xl border px-4 py-3 ${left > 0 ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200"}`}
      >
        <span>
          <span className="block font-semibold">{title}</span>
          <span className={`block text-sm ${left > 0 ? "text-zinc-300" : "text-zinc-600"}`}>
            {left > 0
              ? `${halfway ? `${left} to go in this session` : `Start a session of ${questionCount(left)}`}${doneText}`
              : done > 0
                ? `All done for now${doneText}`
                : "Nothing due right now"}
          </span>
        </span>
        <span aria-hidden>→</span>
      </Link>
      {target && <p className="mt-1 px-4 text-sm text-zinc-600">{target}</p>}
    </div>
  );
}

export function ReviewLinks({ subjects, queues }: { subjects: ReviewSubject[]; queues: Map<string, DailyQueue> }) {
  return (
    <ul className="flex flex-col gap-2">
      {subjects.map((subject) => {
        const queue = queues.get(subject.id);
        return (
          queue && (
            <li key={subject.id}>
              <ReviewLink subject={subject} queue={queue} />
            </li>
          )
        );
      })}
    </ul>
  );
}
