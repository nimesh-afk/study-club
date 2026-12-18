// What the dashboard says about one student, for parents and mentors: counts and
// topic names only, never answers or tries that weren't passed. Pure functions, no I/O.
import { topicPace } from "./plan.ts";
import { addScores, weakestTopics, type Score } from "./scores.ts";
import { reached, type Stage } from "./stages.ts";
import { countByWeek, isThisWeek, subjectWeek, weekTotal, type Studied, type StudyWeek } from "./week.ts";

type Topic = { id: string; subject_id: string; title: string | null; statement: string };
type NamedTopic = { title: string; subject: string };

export type StudentRecord<S, T> = {
  subjects: S[]; // the ones this student takes
  topics: T[]; // every approved topic, in order
  stages: Map<string, Stage>; // by topic; missing means not started
  scores: Map<string, Score>; // by topic
  reviews: Studied[]; // each daily review answer
  passes: Studied[]; // each topic's quiz, when it was passed
};

export type SubjectOverview<S, T> = {
  subject: S;
  topics: T[];
  done: number;
  pace: ReturnType<typeof topicPace>;
  week: StudyWeek;
};

export function studentOverview<S extends { id: string; name: string }, T extends Topic>(r: StudentRecord<S, T>, now: Date) {
  const stageOf = (topicId: string): Stage => r.stages.get(topicId) ?? "locked";
  const subjects: SubjectOverview<S, T>[] = r.subjects.flatMap((subject) => {
    const topics = r.topics.filter((t) => t.subject_id === subject.id);
    if (topics.length === 0) return []; // still being set up
    const done = topics.filter((t) => reached(stageOf(t.id), "checkpoint_passed")).length;
    return [
      { subject, topics, done, pace: topicPace(done, topics.length, now), week: subjectWeek([...r.reviews, ...r.passes], topics, now) },
    ];
  });
  // Only topics of subjects the student takes: one they've dropped doesn't show.
  const named = new Map<string, NamedTopic>(
    subjects.flatMap((s) => s.topics.map((t) => [t.id, { title: t.title ?? t.statement, subject: s.subject.name }] as const)),
  );
  const mine = new Map([...r.scores].filter(([topicId]) => named.has(topicId)));
  return {
    subjects,
    studyDays: weekTotal(subjects.map((s) => s.week)),
    behind: subjects.filter((s) => s.pace?.behind).map((s) => s.subject.name),
    right: addScores([...mine.values()]),
    reviewed: countByWeek(r.reviews.filter((x) => named.has(x.topicId)).map((x) => x.at), now),
    passed: r.passes.flatMap((p) => (isThisWeek(p.at, now) ? (named.get(p.topicId) ?? []) : [])),
    help: weakestTopics(mine, 3).map(({ topicId, score }) => ({ ...named.get(topicId)!, score })),
  };
}
