// This week's study days against the goal. Used on the student's home page and the parent page.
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
