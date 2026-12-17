// What the AI said about one explanation (docs/FEYNMAN.md). Used by the
// student's page and the mentor's list.
import { Science } from "@/components/science";
import type { ExplanationRow } from "@/lib/explain/service";

const mark = { yes: "✓", partly: "½", no: "✗" } as const;
const style = { yes: "text-green-700", partly: "text-amber-700", no: "text-red-700" } as const;
const word = { yes: "Covered", partly: "Partly covered", no: "Missing" } as const;

export function ExplanationResult({ row }: { row: Pick<ExplanationRow, "feedback" | "key_points"> }) {
  const { feedback, key_points: items } = row;
  const count = (covered: "yes" | "partly") => (items ?? []).filter((k) => k.covered === covered).length;
  return (
    <div className="flex flex-col gap-4 text-sm">
      {feedback?.went_well && <p><Science text={feedback.went_well} /></p>}

      {feedback && feedback.mistakes.length > 0 && (
        <div>
          <h3 className="font-semibold">To fix</h3>
          <ul className="mt-1 flex flex-col gap-2">
            {feedback.mistakes.map((m) => (
              <li key={m.said}>
                <span className="text-zinc-600">You said:</span> <Science text={m.said} />
                <br />
                <Science text={m.correction} />
              </li>
            ))}
          </ul>
        </div>
      )}

      {feedback && feedback.to_add.length > 0 && (
        <div>
          <h3 className="font-semibold">To add</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5">
            {feedback.to_add.map((t) => (
              <li key={t}><Science text={t} /></li>
            ))}
          </ul>
        </div>
      )}

      {feedback?.question && (
        <div>
          <h3 className="font-semibold">A question to think about</h3>
          <p className="mt-1"><Science text={feedback.question} /></p>
        </div>
      )}

      {items && (
        <details>
          <summary className="cursor-pointer py-2 font-medium">
            Key points: {count("yes")} of {items.length} covered{count("partly") > 0 && `, ${count("partly")} partly`}
          </summary>
          <ul className="mt-1 space-y-1">
            {items.map((k) => (
              <li key={k.point} className="flex gap-2">
                <span className={`w-4 shrink-0 font-bold ${style[k.covered]}`} aria-label={word[k.covered]} role="img">
                  {mark[k.covered]}
                </span>
                <span><Science text={k.point} /></span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
