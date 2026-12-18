// The top of the parent page for one child: this week at a glance, and topics a
// parent could help with. Counts and topic names only, never answers (CLAUDE.md 6.2).
import { SubjectWeek } from "@/components/study-week";
import { percent, type Score } from "@/lib/progress/scores";
import { PLAN } from "@/lib/progress/plan";
import { weekTotal, type StudyWeek } from "@/lib/progress/week";

export type PassedTopic = { title: string; subject: string };
export type HelpTopic = PassedTopic & { score: Score };

export function ChildSummary({
  name,
  weeks,
  reviewed,
  passed,
  help,
}: {
  name: string;
  weeks: { subjectId: string; name: string; week: StudyWeek }[]; // study days in each subject
  reviewed: { thisWeek: number; lastWeek: number }; // daily review questions answered
  passed: PassedTopic[]; // quizzes passed this week
  help: HelpTopic[]; // topics that need practice, weakest first
}) {
  const total = weekTotal(weeks.map((w) => w.week));
  return (
    <div className="flex flex-col gap-3">
      {weeks.length > 0 && (
        <div className="rounded-xl border border-zinc-200 p-4">
          <p className="font-medium">
            {total.studied} of {total.goal} study days this week
          </p>
          <p className="mt-1 text-sm text-zinc-600">
            The goal is {PLAN.studyDaysPerWeek} days in each subject. Counts days with daily review or a passed quiz.
          </p>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2">
            {weeks.map(({ subjectId, name: subject, week }) => (
              <li key={subjectId}>
                <h3 className="text-sm font-medium">{subject}</h3>
                <SubjectWeek week={week} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-zinc-200 p-4">
          <h3 className="text-sm font-medium text-zinc-600">Daily review this week</h3>
          <p className="mt-1 text-xl font-semibold">
            {reviewed.thisWeek} question{reviewed.thisWeek === 1 ? "" : "s"}
          </p>
          <p className="text-sm text-zinc-600">{reviewed.lastWeek} last week</p>
        </div>
        <div className="rounded-xl border border-zinc-200 p-4">
          <h3 className="text-sm font-medium text-zinc-600">Topic quizzes passed this week</h3>
          {passed.length > 0 ? (
            <ul className="mt-1 flex flex-col gap-1">
              {passed.map((t) => (
                <li key={`${t.subject}:${t.title}`}>
                  {t.title} <span className="text-sm text-zinc-600">· {t.subject}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-1 text-sm">None yet. Passing one takes a perfect score, so a few tries is normal.</p>
          )}
        </div>
      </div>

      {help.length > 0 && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h3 className="font-medium">Where you could help</h3>
          <ul className="mt-2 flex flex-col gap-1">
            {help.map((t) => (
              <li key={`${t.subject}:${t.title}`}>
                {t.title}{" "}
                <span className="text-sm text-zinc-700">
                  · {t.subject} · {t.score.right} of {t.score.tried} right ({percent(t.score.right, t.score.tried)}%)
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-zinc-700">
            You don&apos;t need to know the subject. Ask {name} to teach you one of these for five minutes: explaining it
            shows them what they know and what to go back to.
          </p>
        </div>
      )}
    </div>
  );
}
