// A circle that fills up as a subject is finished, with the percentage inside.
// The same numbers are written next to it, so screen readers skip the circle.
const RADIUS = 27;
const LENGTH = 2 * Math.PI * RADIUS;

export function ProgressRing({ value }: { value: number }) {
  const complete = value >= 100;
  return (
    <svg aria-hidden viewBox="0 0 64 64" className="h-16 w-16 shrink-0">
      <circle cx="32" cy="32" r={RADIUS} strokeWidth="6" className="fill-none stroke-zinc-200" />
      {value > 0 && (
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          strokeWidth="6"
          strokeLinecap={complete ? "butt" : "round"}
          strokeDasharray={`${(LENGTH * Math.min(value, 100)) / 100} ${LENGTH}`}
          transform="rotate(-90 32 32)" // start at the top
          className={`stroke-green-700 ${complete ? "fill-green-700" : "fill-none"}`}
        />
      )}
      {complete ? (
        <path d="M21 33l8 8 15-17" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <text x="32" y="37" textAnchor="middle" className="fill-zinc-900 text-[15px] font-semibold">
          {value}%
        </text>
      )}
    </svg>
  );
}
