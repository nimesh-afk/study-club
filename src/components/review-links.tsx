// One "start daily review" button for each subject the student has cards in.
import Link from "next/link";
import type { DailyQueue } from "@/lib/srs/queue";

export type ReviewSubject = { id: string; code: string; name: string };

export const questionCount = (n: number) => `${n} question${n === 1 ? "" : "s"}`;

export function ReviewLinks({ subjects, queues }: { subjects: ReviewSubject[]; queues: Map<string, DailyQueue> }) {
  return (
    <ul className="flex flex-col gap-2">
      {subjects.map((subject) => {
        const queue = queues.get(subject.id);
        if (!queue) return null;
        const ready = queue.cards.length;
        return (
          <li key={subject.id}>
            <Link
              href={`/student/review?subject=${subject.code}`}
              className={`flex items-center justify-between gap-3 rounded-xl border p-4 ${ready > 0 ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-200"}`}
            >
              <span>
                <span className="block font-semibold">{subject.name}</span>
                <span className={`block text-sm ${ready > 0 ? "text-zinc-300" : "text-zinc-600"}`}>
                  {ready > 0
                    ? `${questionCount(ready)} ready${queue.doneToday > 0 ? ` · ${queue.doneToday} done today` : ""}`
                    : queue.doneToday > 0
                      ? `All done for now (${questionCount(queue.doneToday)} today)`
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
