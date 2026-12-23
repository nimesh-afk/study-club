// Study Club for tutors (roadmap job B, Nimesh 23 December 2026). Pure rules, with tests.
// A tutor is an adult the admin adds, linked to their own students. They see each student's
// progress like a parent does (days studied, quizzes tried and passed, daily review, stuck
// topics), never answers, and never another tutor's students.

// The admin switch. While it's false: the People page can't add a tutor or link one, a tutor
// who logs in sees "not open yet", and nothing changes for anyone else. Nimesh: no tutors are
// invited until there are 100+ free or 10+ Premium students. Switch on only with his yes.
export const TUTORS_OPEN: boolean = false;

// Melbourne month of a moment, e.g. "2027-02".
export function melbourneMonth(at: Date | string): string {
  const parts = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Melbourne", year: "numeric", month: "2-digit" }).formatToParts(
    typeof at === "string" ? new Date(at) : at,
  );
  return `${parts.find((p) => p.type === "year")!.value}-${parts.find((p) => p.type === "month")!.value}`;
}

// The month before, e.g. "2027-01" for "2027-02".
export function previousMonth(month: string): string {
  const [y, m] = month.split("-").map(Number);
  return m === 1 ? `${y - 1}-12` : `${y}-${String(m - 1).padStart(2, "0")}`;
}

// How many of each tutor's students were active in a month: answered at least one daily review
// question or tried at least one quiz. A student linked to two tutors counts for both.
export function activeStudentsByTutor(
  links: { student_id: string; tutor_id: string }[],
  activity: { student_id: string; at: string }[],
  month: string,
): Map<string, { students: number; active: number }> {
  const activeStudents = new Set(activity.filter((a) => melbourneMonth(a.at) === month).map((a) => a.student_id));
  const out = new Map<string, { students: number; active: number }>();
  for (const l of links) {
    const row = out.get(l.tutor_id) ?? { students: 0, active: 0 };
    row.students += 1;
    if (activeStudents.has(l.student_id)) row.active += 1;
    out.set(l.tutor_id, row);
  }
  return out;
}

// Quizzes a tutor may see: how many were tried and how many passed, in the last 7 days.
// Counts only: never which answers were wrong.
export function quizCounts(attempts: { status: string; passed: boolean | null; created_at: string }[], now: Date) {
  const since = now.getTime() - 7 * 86_400_000;
  const recent = attempts.filter((a) => a.status === "marked" && new Date(a.created_at).getTime() >= since);
  return { tried: recent.length, passed: recent.filter((a) => a.passed).length };
}
