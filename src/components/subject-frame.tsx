// The look of one subject's card, shared by the student's home page and the dashboard
// for parents and mentors: name, share of topics complete, the year plan and study days.
import type { ReactNode } from "react";
import { ProgressRing } from "@/components/progress-ring";
import { SubjectWeek } from "@/components/study-week";
import { SubjectSymbol, subjectLook } from "@/components/subject-look";
import { topicPace } from "@/lib/progress/plan";
import { percent } from "@/lib/progress/scores";
import type { StudyWeek } from "@/lib/progress/week";

export function SubjectFrame({
  subject,
  done,
  total,
  week,
  children,
}: {
  subject: { code: string; name: string };
  done: number; // topics complete
  total: number;
  week: StudyWeek;
  children: ReactNode;
}) {
  const pace = topicPace(done, total, new Date());
  return (
    <section className="min-w-0 overflow-hidden rounded-xl border border-zinc-200">
      <div className={`flex items-center gap-3 px-4 py-2 sm:py-3 ${subjectLook(subject.code).tint}`}>
        <SubjectSymbol code={subject.code} />
        <h2 className="text-lg font-semibold">{subject.name}</h2>
      </div>
      <div className="p-3 sm:p-4">
        <div className="flex items-center gap-4">
          <ProgressRing value={percent(done, total)} />
          <div className="min-w-0">
            <p className="font-medium">
              {done} of {total} topics complete
            </p>
            {pace && <p className={`text-sm ${pace.behind ? "font-medium text-amber-800" : "text-zinc-600"}`}>{pace.text}</p>}
          </div>
        </div>
        <div className="mt-3 sm:mt-4">
          <SubjectWeek week={week} />
        </div>
        {children}
      </div>
    </section>
  );
}
