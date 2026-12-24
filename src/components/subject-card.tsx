// Everything for one subject on the student's home page: how much is complete,
// this week's study days, the daily review, the next quiz and the topics.
import Link from "next/link";
import { Collapsible } from "@/components/collapsible";
import { SubjectTopics, type DashboardSubject, type DashboardTopic } from "@/components/progress-dashboard";
import { SubjectFrame } from "@/components/subject-frame";
import { ReviewLink } from "@/components/review-links";
import { PartsMapLink } from "@/components/student-dashboard";
import type { Score } from "@/lib/progress/scores";
import { nextQuizTopic, reached, type Stage } from "@/lib/progress/stages";
import type { StudyWeek } from "@/lib/progress/week";
import type { DailyQueue } from "@/lib/srs/queue";

export function SubjectCard({
  studentId,
  subject,
  topics,
  stageOf,
  scores,
  week,
  queue,
  questions,
  partsMap = false,
}: {
  studentId: string;
  subject: DashboardSubject & { code: string };
  topics: DashboardTopic[]; // this subject's topics, in order
  stageOf: (topicId: string) => Stage;
  scores: Map<string, Score>;
  week: StudyWeek; // study days in this subject
  queue?: DailyQueue; // none until the first quiz
  questions: number; // how many questions the subject has
  partsMap?: boolean; // the subject has a parts map
}) {
  const done = topics.filter((t) => reached(stageOf(t.id), "checkpoint_passed")).length;
  const next = nextQuizTopic(topics, stageOf);
  return (
    <SubjectFrame subject={subject} done={done} total={topics.length} week={week}>
      <div className="mt-3 flex flex-col gap-2 sm:mt-4">
        {queue ? (
          <ReviewLink subject={subject} queue={queue} title="Daily review" questions={questions} />
        ) : (
          <p className="text-sm text-zinc-600">Daily review starts after your first quiz in this subject.</p>
        )}
        {next && (
          <Link
            href={`/student/topics/${next.id}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-zinc-300 px-4 py-3 hover:bg-zinc-50"
          >
            <span>
              <span className="block font-semibold">Next quiz</span>
              <span className="block text-sm text-zinc-600">{next.title ?? next.statement}</span>
            </span>
            <span aria-hidden>→</span>
          </Link>
        )}
      </div>
      {partsMap && <PartsMapLink href={`/student/parts?subject=${subject.id}`} />}

      <Collapsible
        id={`${studentId}:${subject.id}:topics`}
        defaultOpen={false}
        className="mt-2 rounded-xl border border-zinc-200"
        summary={<h3 className="font-semibold">All topics and scores</h3>}
      >
        <SubjectTopics studentId={studentId} subject={subject} topics={topics} stageOf={stageOf} scores={scores} linkTopics />
      </Collapsible>
    </SubjectFrame>
  );
}
