// The progress dashboard: how much of each subject is done, and how the
// student is going on each topic's questions. Students see their own; parents
// see their linked children's. The caller fetches the data and checks access.
import { groupByArea } from "@/lib/areas";
import { STAGE_STYLE } from "@/components/student-progress";
import { STAGE_LABEL, reached, type Stage } from "@/lib/progress/stages";
import { addScores, needsPractice, percent, type Score } from "@/lib/progress/scores";

export type DashboardSubject = { id: string; name: string; grouping_label: string };
export type DashboardTopic = {
  id: string;
  subject_id: string;
  title: string | null;
  statement: string;
  unit: string | null;
  area_of_study: string;
};

// The numbers are always written next to the bar, so the bar itself is hidden from screen readers.
function Bar({ value, thick }: { value: number; thick?: boolean }) {
  return (
    <div aria-hidden className={`overflow-hidden rounded bg-zinc-200 ${thick ? "h-3" : "h-1.5"}`}>
      <div className="h-full rounded bg-zinc-900" style={{ width: `${value}%` }} />
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-lg bg-zinc-50 p-3">
      <p className="text-xl font-semibold">{value}</p>
      <p className="text-sm text-zinc-600">{label}</p>
    </div>
  );
}

export function ProgressDashboard({
  subjects,
  topics,
  stageOf,
  scores,
}: {
  subjects: DashboardSubject[];
  topics: DashboardTopic[];
  stageOf: (topicId: string) => Stage;
  scores: Map<string, Score>;
}) {
  const withTopics = subjects.filter((s) => topics.some((t) => t.subject_id === s.id));
  if (withTopics.length === 0) return <p className="text-zinc-600">No topics are ready yet.</p>;
  return (
    <div className="flex flex-col gap-10">
      {withTopics.map((subject) => {
        const list = topics.filter((t) => t.subject_id === subject.id);
        const done = list.filter((t) => reached(stageOf(t.id), "checkpoint_passed")).length;
        const secure = list.filter((t) => reached(stageOf(t.id), "secure")).length;
        const total = addScores(list.map((t) => scores.get(t.id)));
        return (
          <section key={subject.id}>
            <h2 className="text-lg font-semibold">{subject.name}</h2>
            <p className="mt-2 mb-1.5 text-sm">
              <strong>{percent(done, list.length)}% complete</strong> · {done} of {list.length} topics
            </p>
            <Bar value={percent(done, list.length)} thick />
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Stat
                value={total.tried ? `${percent(total.right, total.tried)}%` : "–"}
                label={total.tried ? `questions right (${total.right} of ${total.tried} tried)` : "no questions tried yet"}
              />
              <Stat value={`${secure} of ${list.length}`} label="topics secure (remembered over weeks)" />
            </div>

            {groupByArea(list, subject.grouping_label).map((group) => (
              <div key={group.topics[0].id} className="mt-5">
                <h3 className="mb-2 text-sm font-medium text-zinc-700">{group.label}</h3>
                <ul className="divide-y divide-zinc-200 rounded-xl border border-zinc-200">
                  {group.topics.map((t) => {
                    const stage = stageOf(t.id);
                    const score = scores.get(t.id);
                    return (
                      <li key={t.id} className="px-4 py-3">
                        <div className="flex items-start justify-between gap-3">
                          <span>{t.title ?? t.statement}</span>
                          <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${STAGE_STYLE[stage]}`}>
                            {stage === "locked" && score ? "Started" : STAGE_LABEL[stage]}
                          </span>
                        </div>
                        {score && (
                          <>
                            <p className="mt-1 mb-1.5 text-sm text-zinc-600">
                              {score.right} of {score.tried} questions right · {percent(score.right, score.tried)}%
                              {needsPractice(score) && <strong className="text-zinc-900"> · Needs practice</strong>}
                            </p>
                            <Bar value={percent(score.right, score.tried)} />
                          </>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </div>
            ))}
          </section>
        );
      })}
      <p className="text-sm text-zinc-600">
        A topic is complete once its checkpoint quiz is passed. Each question counts once, by the latest answer in a quiz
        or daily review. In daily review, students rate their own written answers.
      </p>
    </div>
  );
}
