// One "start daily review" button for each subject the student has cards in.
import Link from "next/link";
import { reviewSession, type DailyQueue } from "@/lib/srs/queue";

export type ReviewSubject = { id: string; code: string; name: string };

export const questionCount = (n: number) => `${n} question${n === 1 ? "" : "s"}`;

// Starts (or carries on) a session. `after` starts the next one once a session is finished.
export const sessionLink = (code: string, answersToday: number) =>
  `/student/review?subject=${code}&after=${answersToday}`;

export function ReviewLinks({ subjects, queues }: { subjects: ReviewSubject[]; queues: Map<string, DailyQueue> }) {
  return (
    <ul className="flex flex-col gap-2">
      {subjects.map((subject) => {
        const queue = queues.get(subject.id);
        if (!queue) return null;
        const done = queue.answersToday;
        const { left } = reviewSession(done, queue.cards.length, done);
        const doneText = done > 0 ? ` · ${done} done today` : "";
        const halfway = !reviewSession(done, 0).finished && done > 0;
        return (
          <li key={subject.id}>
            <Link
              href={sessionLink(subject.code, done)}
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${left > 0 ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200"}`}
            >
              <span>
                <span className="block font-semibold">{subject.name}</span>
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
          </li>
        );
      })}
    </ul>
  );
}
