// The progress dashboard: how much of each subject is done, and how the
// student is going on each topic's questions. The whole dashboard is on the
// parent page; the student's home page uses SubjectTopics inside its own cards
// (subject-card.tsx). Subjects and areas of study open and close. The caller
// fetches the data and checks access.
import Link from "next/link";
import { Collapsible } from "@/components/collapsible";
import { groupByArea } from "@/lib/areas";
import { STAGE_STYLE } from "@/components/student-progress";
import { STAGE_LABEL, canStartTopic, reached, type Stage } from "@/lib/progress/stages";
import { topicPace } from "@/lib/progress/plan";
import { addScores, needsPractice, percent, type Score } from "@/lib/progress/scores";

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
  studentId,
  subjects,
  topics,
  stageOf,
  scores,
}: {
  studentId: string;
  subjects: DashboardSubject[];
  topics: DashboardTopic[];
  stageOf: (topicId: string) => Stage;
  scores: Map<string, Score>;
}) {
  const withTopics = subjects.filter((s) => topics.some((t) => t.subject_id === s.id));
  if (withTopics.length === 0) return <p className="text-zinc-600">No topics are ready yet.</p>;
  const started = (t: DashboardTopic) => stageOf(t.id) !== "locked" || scores.has(t.id);
  const nothingStarted = !topics.some(started);

  return (
    <div className="flex flex-col gap-4">
      {withTopics.map((subject, subjectIndex) => {
        const list = topics.filter((t) => t.subject_id === subject.id);
        const done = list.filter((t) => reached(stageOf(t.id), "checkpoint_passed")).length;
        const pace = topicPace(done, list.length, new Date());
        const subjectStarted = list.some(started);
        return (
          <Collapsible
            key={subject.id}
            id={`${studentId}:${subject.id}`}
            // Open what the student is working on; for a new student, the first subject.
            defaultOpen={subjectStarted || (nothingStarted && subjectIndex === 0)}
            className="rounded-xl border border-zinc-200"
            summary={
              <>
                <h2 className="text-lg font-semibold">{subject.name}</h2>
                <p className="mt-1 mb-1.5 text-sm">
                  <strong>{percent(done, list.length)}% complete</strong> · {done} of {list.length} topics
                </p>
                <Bar value={percent(done, list.length)} thick />
                {pace && (
                  <p className={`mt-1.5 text-sm ${pace.behind ? "font-medium text-amber-800" : "text-zinc-600"}`}>{pace.text}</p>
                )}
              </>
            }
          >
            <SubjectTopics
              studentId={studentId}
              subject={subject}
              topics={list}
              stageOf={stageOf}
              scores={scores}
            />
          </Collapsible>
        );
      })}
      <ScoresNote />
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
