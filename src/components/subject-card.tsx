// Everything for one subject on the student's home page: how much is complete,
// this week's study days, the daily review, the next quiz and the topics.
import Link from "next/link";
import { Collapsible } from "@/components/collapsible";
import { SubjectTopics, type DashboardSubject, type DashboardTopic } from "@/components/progress-dashboard";
import { ProgressRing } from "@/components/progress-ring";
import { ReviewLink } from "@/components/review-links";
import { SubjectSymbol, subjectLook } from "@/components/subject-look";
import { SubjectWeek } from "@/components/study-week";
import { topicPace } from "@/lib/progress/plan";
import { percent, type Score } from "@/lib/progress/scores";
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
}: {
  studentId: string;
  subject: DashboardSubject & { code: string };
  topics: DashboardTopic[]; // this subject's topics, in order
  stageOf: (topicId: string) => Stage;
  scores: Map<string, Score>;
  week: StudyWeek; // study days in this subject
  queue?: DailyQueue; // none until the first quiz
  questions: number; // how many questions the subject has
}) {
  const done = topics.filter((t) => reached(stageOf(t.id), "checkpoint_passed")).length;
  const pace = topicPace(done, topics.length, new Date());
  const next = nextQuizTopic(topics, stageOf);
  return (
    <section className="overflow-hidden rounded-xl border border-zinc-200">
      <div className={`flex items-center gap-3 px-4 py-3 ${subjectLook(subject.code).tint}`}>
        <SubjectSymbol code={subject.code} />
        <h2 className="text-lg font-semibold">{subject.name}</h2>
      </div>
      <div className="p-4">
        <div className="flex items-center gap-4">
          <ProgressRing value={percent(done, topics.length)} />
          <div className="min-w-0">
            <p className="font-medium">
              {done} of {topics.length} topics complete
            </p>
            {pace && <p className={`text-sm ${pace.behind ? "font-medium text-amber-800" : "text-zinc-600"}`}>{pace.text}</p>}
          </div>
        </div>

        <div className="mt-4">
          <SubjectWeek week={week} />
        </div>

        <div className="mt-4 flex flex-col gap-2">
          {queue ? (
            <ReviewLink subject={subject} queue={queue} title="Daily review" questions={questions} />
          ) : (
            <p className="text-sm text-zinc-600">Daily review starts after your first quiz in this subject.</p>
          )}
          {next && (
            <Link
              href={`/student/topics/${next.id}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-zinc-300 p-4 hover:bg-zinc-50"
            >
              <span>
                <span className="block font-semibold">Next quiz</span>
                <span className="block text-sm text-zinc-600">{next.title ?? next.statement}</span>
              </span>
              <span aria-hidden>→</span>
            </Link>
          )}
        </div>

        <Collapsible
          id={`${studentId}:${subject.id}:topics`}
          defaultOpen={false}
          className="mt-2 rounded-xl border border-zinc-200"
          summary={<h3 className="font-semibold">All topics and scores</h3>}
        >
          <SubjectTopics studentId={studentId} subject={subject} topics={topics} stageOf={stageOf} scores={scores} linkTopics />
        </Collapsible>
      </div>
    </section>
  );
}
