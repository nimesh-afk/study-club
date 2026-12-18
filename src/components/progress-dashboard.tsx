// One subject's topics with the student's stage and score on each. Used on the
// student's home page (topics are links) and the dashboard for parents and mentors
// (no links). The caller fetches the data and checks access.
import Link from "next/link";
import { Collapsible } from "@/components/collapsible";
import { groupByArea } from "@/lib/areas";
import { STAGE_LABEL, canStartTopic, reached, type Stage } from "@/lib/progress/stages";
import { addScores, needsPractice, percent, type Score } from "@/lib/progress/scores";

const STAGE_STYLE: Record<Stage, string> = {
  locked: "bg-zinc-100 text-zinc-700",
  notes_in: "bg-blue-100 text-blue-900",
  checkpoint_passed: "bg-indigo-100 text-indigo-900",
  practising: "bg-amber-100 text-amber-900",
  secure: "bg-green-100 text-green-900",
  explained: "bg-green-200 text-green-950",
};

export type DashboardSubject = { id: string; name: string; grouping_label: string };
export type DashboardTopic = {
  id: string;
  subject_id: string;
  title: string | null;
  statement: string;
  unit: string | null;
  area_of_study: string;
  locked: boolean;
  sort_order: number;
};

// The numbers are always written next to the bar, so the bar itself is hidden from screen readers.
function Bar({ value }: { value: number }) {
  return (
    <div aria-hidden className="h-1.5 overflow-hidden rounded bg-zinc-200">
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

export function ScoresNote() {
  return (
    <p className="text-sm text-zinc-600">
      A topic is complete once its checkpoint quiz is passed. Each question counts once, by the latest answer in a quiz or
      daily review. In daily review, students rate their own written answers.
    </p>
  );
}

// One subject's topics under their areas of study, with scores. The caller draws what goes around it.
export function SubjectTopics({
  studentId,
  subject,
  topics,
  stageOf,
  scores,
  linkTopics = false,
}: {
  studentId: string;
  subject: DashboardSubject;
  topics: DashboardTopic[]; // this subject's topics, in order
  stageOf: (topicId: string) => Stage;
  scores: Map<string, Score>;
  linkTopics?: boolean;
}) {
  const started = (t: DashboardTopic) => stageOf(t.id) !== "locked" || scores.has(t.id);
  const isDone = (t: DashboardTopic) => reached(stageOf(t.id), "checkpoint_passed");
  const subjectStarted = topics.some(started);
  const secure = topics.filter((t) => reached(stageOf(t.id), "secure")).length;
  const total = addScores(topics.map((t) => scores.get(t.id)));
  return (
    <div className="px-3 pb-3 sm:px-4 sm:pb-4">
      <div className="grid grid-cols-2 gap-2">
        <Stat
          value={total.tried ? `${percent(total.right, total.tried)}%` : "–"}
          label={total.tried ? `questions right (${total.right} of ${total.tried} tried)` : "no questions tried yet"}
        />
        <Stat value={`${secure} of ${topics.length}`} label="topics secure (remembered over weeks)" />
      </div>

      {groupByArea(topics, subject.grouping_label).map((group, groupIndex) => (
        <Collapsible
          key={group.topics[0].id}
          id={`${studentId}:${group.topics[0].id}`}
          defaultOpen={group.topics.some(started) || (!subjectStarted && groupIndex === 0)}
          className="mt-3 rounded-xl border border-zinc-200"
          summary={
            <>
              <h3 className="text-sm font-medium">{group.label}</h3>
              <p className="mt-0.5 text-sm text-zinc-600">
                {group.topics.filter(isDone).length} of {group.topics.length} complete
              </p>
            </>
          }
        >
          <ul className="divide-y divide-zinc-200 border-t border-zinc-200">
            {group.topics.map((t) => {
              const row = (
                <TopicRow
                  topic={t}
                  stage={stageOf(t.id)}
                  open={canStartTopic(t, topics, stageOf)}
                  score={scores.get(t.id)}
                />
              );
              return (
                <li key={t.id}>
                  {linkTopics ? (
                    <Link href={`/student/topics/${t.id}`} className="block px-4 py-3 hover:bg-zinc-50">
                      {row}
                    </Link>
                  ) : (
                    <div className="px-4 py-3">{row}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </Collapsible>
      ))}
    </div>
  );
}

function TopicRow({ topic, stage, open, score }: { topic: DashboardTopic; stage: Stage; open: boolean; score?: Score }) {
  const later = stage === "locked" && !open;
  return (
    <>
      <div className="flex items-start justify-between gap-3">
        <span className={later ? "text-zinc-400" : ""}>{topic.title ?? topic.statement}</span>
        <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${STAGE_STYLE[stage]}`}>
          {later ? "Later" : stage === "locked" && score ? "Started" : STAGE_LABEL[stage]}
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
    </>
  );
}
