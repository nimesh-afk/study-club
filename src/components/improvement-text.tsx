import { percent } from "@/lib/progress/scores";
import { MIN_REPEATED, type Improvement } from "@/lib/ratings/improvement";
import { showTime } from "@/lib/ratings/times";

// First answers compared with latest answers, on questions seen more than once.
export function ImprovementText({ improvement }: { improvement: Improvement | null }) {
  if (!improvement || improvement.repeated < MIN_REPEATED)
    return <>Repeated questions: not enough yet ({improvement?.repeated ?? 0} of {MIN_REPEATED}).</>;
  const { repeated, firstRight, latestRight, timed, firstMs, latestMs } = improvement;
  return (
    <>
      {repeated} repeated questions: {percent(firstRight, repeated)}% right the first time, {percent(latestRight, repeated)}% the
      latest time.
      {timed >= MIN_REPEATED && firstMs !== null && latestMs !== null && (
        <>
          {" "}
          Multiple choice: usually {showTime(firstMs)} at first, now {showTime(latestMs)}.
        </>
      )}
    </>
  );
}
