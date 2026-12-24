// The dashboard parents and mentors see for a student. The same for both for now
// (Nimesh, 18 Dec 2026), so it only holds what a parent may see (CLAUDE.md 6.2).
import Link from "next/link";
import { Collapsible } from "@/components/collapsible";
import { ScoresNote, SubjectTopics, type DashboardSubject, type DashboardTopic } from "@/components/progress-dashboard";
import { SubjectFrame } from "@/components/subject-frame";
import type { studentOverview } from "@/lib/progress/overview";
import { percent, type Score } from "@/lib/progress/scores";
import type { Stage } from "@/lib/progress/stages";

export type DashboardStudent = {
  id: string;
  name: string;
  yearLevel: number | null;
  stages: Map<string, Stage>;
  scores: Map<string, Score>;
  overview: ReturnType<typeof studentOverview<DashboardSubject & { code: string }, DashboardTopic>>;
  partsSubjects: Set<string>; // subjects that have a parts map
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// Everyone this person can see, when there's more than one student. Tap one to open it.
export function StudentList({ students, href }: { students: DashboardStudent[]; href: string }) {
  return (
    <ul className="flex flex-col gap-3">
      {students.map(({ id, name, yearLevel, overview: o }) => (
        <li key={id}>
          <Link
            href={`${href}?student=${id}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200 p-4 hover:bg-zinc-50"
          >
            <span className="min-w-0">
              <span className="block font-semibold">
                {name}
                {yearLevel && <span className="font-normal text-zinc-600"> · Year {yearLevel}</span>}
              </span>
              <span className="block text-sm text-zinc-600">
                {o.subjects.length === 0
                  ? "No subjects ready yet"
                  : `This week: ${o.studyDays.studied} of ${o.studyDays.goal} study days · ${plural(o.reviewed.thisWeek, "review question")} · ${
                      o.passed.length === 1 ? "1 quiz" : `${o.passed.length} quizzes`
                    } passed`}
              </span>
              {o.behind.length > 0 && <span className="block text-sm font-medium text-amber-800">Behind in {o.behind.join(", ")}</span>}
            </span>
            <span aria-hidden>→</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function Tile({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-xl border border-zinc-200 p-4">
      <p className="text-sm text-zinc-600">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
      {note && <p className="text-sm text-zinc-600">{note}</p>}
    </div>
  );
}

export function StudentDashboard({ student }: { student: DashboardStudent }) {
  const { id, name, yearLevel, stages, scores, overview: o, partsSubjects } = student;
  const stageOf = (topicId: string): Stage => stages.get(topicId) ?? "locked";
  return (
    <>
      <h1 className="text-2xl font-semibold">
        {name}
        {yearLevel && <span className="font-normal text-zinc-600"> · Year {yearLevel}</span>}
      </h1>

      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Tile label="Study days this week" value={`${o.studyDays.studied} of ${o.studyDays.goal}`} />
        <Tile label="Review questions this week" value={String(o.reviewed.thisWeek)} note={`${o.reviewed.lastWeek} last week`} />
        <Tile label="Quizzes passed this week" value={String(o.passed.length)} />
        <Tile
          label="Questions right"
          value={o.right.tried ? `${percent(o.right.right, o.right.tried)}%` : "–"}
          note={o.right.tried ? `of ${o.right.tried} tried` : "none tried yet"}
        />
      </div>

      {o.passed.length > 0 && (
        <p className="mt-3 rounded-xl bg-green-50 p-4">
          <strong>Passed this week:</strong> {o.passed.map((t) => `${t.title} (${t.subject})`).join(", ")}
        </p>
      )}

      {o.help.length > 0 && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4">
          <h2 className="font-medium">Where you could help</h2>
          <ul className="mt-2 flex flex-col gap-1">
            {o.help.map((t) => (
              <li key={`${t.subject}:${t.title}`}>
                {t.title}{" "}
                <span className="text-sm text-zinc-700">
                  · {t.subject} · {t.score.right} of {t.score.tried} right ({percent(t.score.right, t.score.tried)}%)
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-sm text-zinc-700">
            Ask {name} to teach you one of these for five minutes. Explaining it shows them what they know and what to go back
            to, and you don&apos;t need to know the subject.
          </p>
        </div>
      )}

      {o.subjects.length === 0 && <p className="mt-6 text-zinc-600">No topics are ready yet.</p>}
      <div className="mt-6 mb-4 grid items-start gap-4 sm:grid-cols-2">
        {o.subjects.map(({ subject, topics, done, week }) => (
          <SubjectFrame key={subject.id} subject={subject} done={done} total={topics.length} week={week}>
            {partsSubjects.has(subject.id) && <PartsMapLink href={`/progress/parts?student=${id}&subject=${subject.id}`} />}
            <Collapsible
              id={`${id}:${subject.id}:topics`}
              defaultOpen={false}
              className="mt-4 rounded-xl border border-zinc-200"
              summary={<h3 className="font-semibold">All topics and scores</h3>}
            >
              <SubjectTopics studentId={id} subject={subject} topics={topics} stageOf={stageOf} scores={scores} />
            </Collapsible>
          </SubjectFrame>
        ))}
      </div>
      <p className="mb-2 text-sm text-zinc-600">
        A study day is a day with daily review or a passed quiz in that subject. Quizzes that weren&apos;t passed, answers and
        notes aren&apos;t shown here.
      </p>
      <ScoresNote />
    </>
  );
}

// A link to a subject's parts map (heat map), for the dashboards and the student's subject cards.
export function PartsMapLink({ href }: { href: string }) {
  return (
    <Link href={href} className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-zinc-300 p-4 hover:bg-zinc-50">
      <span>
        <span className="block font-semibold">Parts map</span>
        <span className="block text-sm text-zinc-600">How it&apos;s going on each small part of every topic</span>
      </span>
      <span aria-hidden>→</span>
    </Link>
  );
}
