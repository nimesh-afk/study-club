// One subject's study days this week against the goal, on the student's home page and the parent page.
import type { StudyWeek } from "@/lib/progress/week";

export function SubjectWeek({ week }: { week: StudyWeek }) {
  const { days, studied, goal, weeksInARow } = week;
  return (
    <div>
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
