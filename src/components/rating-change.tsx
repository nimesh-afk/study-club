import { TREND_DAYS } from "@/lib/ratings/ratings";

// "Up 24 in the last 4 weeks", or nothing until there's enough to compare.
export function RatingChange({ change }: { change: number | null }) {
  if (change === null) return null;
  const weeks = TREND_DAYS / 7;
  if (change === 0) return <>No change in the last {weeks} weeks</>;
  return (
    <>
      {change > 0 ? "Up" : "Down"} {Math.abs(change)} in the last {weeks} weeks
    </>
  );
}
