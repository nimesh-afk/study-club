// What the AI said about one written answer in the daily review.
import { Science } from "@/components/science";
import type { AnswerCheck } from "@/lib/review-check/rules";

const mark = { yes: "✓", partly: "½", no: "✗" } as const;
const style = { yes: "text-green-700", partly: "text-amber-700", no: "text-red-700" } as const;
const word = { yes: "Covered", partly: "Partly covered", no: "Missing" } as const;

export function AiCheckResult({ check }: { check: AnswerCheck }) {
  return (
    <div className="flex flex-col gap-4 text-sm">
      <div>
        <h2 className="text-base font-semibold">The AI&apos;s check</h2>
        {check.feedback && <p className="mt-1"><Science text={check.feedback} /></p>}
      </div>

      <div>
        <h3 className="font-semibold">Marking points</h3>
        <ul className="mt-1 space-y-1">
          {check.points.map((p, i) => (
            <li key={i} className="flex gap-2">
              <span className={`w-4 shrink-0 font-bold ${style[p.covered]}`} aria-label={word[p.covered]} role="img">
                {mark[p.covered]}
              </span>
              <span className="min-w-0 break-words"><Science text={p.point} /></span>
            </li>
          ))}
        </ul>
      </div>

      {check.mistakes.length > 0 && (
        <div>
          <h3 className="font-semibold">To fix</h3>
          <ul className="mt-1 flex flex-col gap-2">
            {check.mistakes.map((m, i) => (
              <li key={i}>
                <span className="text-zinc-600">You said:</span> <Science text={m.said} />
                <br />
                <Science text={m.correction} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {check.explanation && (
        <div>
          <h3 className="font-semibold">Why</h3>
          <p className="mt-1 whitespace-pre-line"><Science text={check.explanation} /></p>
        </div>
      )}

      <p className="text-xs text-zinc-600">
        Checked by an AI, not a person. It can be wrong: if it doesn&apos;t look right, compare with the model answer or
        ask a mentor.
      </p>
    </div>
  );
}
