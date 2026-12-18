// This week's study days against the goal. StudyWeekStrip: all subjects together, on the
// parent page. SubjectWeek: one subject, on the student's home page.
import type { StudyWeek } from "@/lib/progress/week";

export function StudyWeekStrip({ week, note }: { week: StudyWeek; note?: string }) {
  const { days, studied, goal, weeksInARow } = week;
  const left = goal - studied;
  return (
    <div className="rounded-xl border border-zinc-200 p-4">
      <p className="font-medium">
        {studied} of {goal} study days this week
      </p>
      <ul className="mt-3 grid grid-cols-7 gap-1 text-center">
        {days.map((d) => (
          <li key={d.name}>
            <span
              aria-hidden
              className={`mx-auto flex h-8 w-8 items-center justify-center rounded-full text-sm ${
                d.studied
                  ? "bg-green-700 text-white"
                  : d.isToday
                    ? "border-2 border-zinc-900"
                    : "border border-zinc-300"
              }`}
            >
              {d.studied ? "✓" : ""}
            </span>
            <span aria-hidden className={`mt-1 block text-xs ${d.isToday ? "font-semibold" : "text-zinc-600"}`}>
              {d.name.slice(0, 3)}
            </span>
            <span className="sr-only">
              {d.name}
              {d.isToday ? " (today)" : ""}: {d.studied ? "studied" : "no study"}
            </span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-sm text-zinc-600">
        {left > 0 ? `${left} more to reach the weekly goal. Any ${goal} days count.` : "Weekly goal reached. Any more days are a bonus."}
        {weeksInARow > 1 ? ` Goal reached ${weeksInARow} weeks in a row.` : ""}
      </p>
      {note && <p className="mt-1 text-sm text-zinc-600">{note}</p>}
    </div>
  );
}

export function SubjectWeek({ week }: { week: StudyWeek }) {
  const { days, studied, goal, weeksInARow } = week;
  return (
    <div className="mt-4">
      <p className="text-sm">
        <strong>
          {studied} of {goal}
        </strong>{" "}
        study days this week
        {studied >= goal ? " · Goal reached" : ""}
        {weeksInARow > 1 ? ` · ${weeksInARow} weeks in a row` : ""}
      </p>
      <ul className="mt-2 flex gap-1.5">
        {days.map((d) => (
          <li key={d.name}>
            <span
              aria-hidden
              className={`flex h-7 w-7 items-center justify-center rounded-full text-xs ${
                d.studied ? "bg-green-700 text-white" : d.isToday ? "border-2 border-zinc-900 font-semibold" : "border border-zinc-300 text-zinc-600"
              }`}
            >
              {d.studied ? "✓" : d.name[0]}
            </span>
            <span className="sr-only">
              {d.name}
              {d.isToday ? " (today)" : ""}: {d.studied ? "studied" : "no study"}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
