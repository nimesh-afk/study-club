// The next topic to take a quiz on in each subject: the first one, in topic
// order, that is open and not passed yet. A suggestion only; any open topic can be taken.
import Link from "next/link";
import type { DashboardSubject, DashboardTopic } from "@/components/progress-dashboard";
import { canStartTopic, reached, type Stage } from "@/lib/progress/stages";

export function NextQuizzes({
  subjects,
  topics,
  stageOf,
}: {
  subjects: DashboardSubject[];
  topics: DashboardTopic[]; // in topic order
  stageOf: (topicId: string) => Stage;
}) {
  const next = subjects.flatMap((subject) => {
    const list = topics.filter((t) => t.subject_id === subject.id);
    const topic = list.find((t) => !reached(stageOf(t.id), "checkpoint_passed") && canStartTopic(t, list, stageOf));
    return topic ? [{ subject, topic }] : [];
  });
  if (next.length === 0) return null;
  return (
    <section className="mt-8">
      <h2 className="mb-2 font-semibold">Next quiz</h2>
      <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200">
        {next.map(({ subject, topic }) => (
          <li key={subject.id}>
            <Link href={`/student/topics/${topic.id}`} className="flex items-center justify-between gap-3 px-4 py-3 hover:bg-zinc-50">
              <span>
                <span className="block text-sm text-zinc-600">{subject.name}</span>
                <span className="block">{topic.title ?? topic.statement}</span>
              </span>
              <span aria-hidden>→</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
