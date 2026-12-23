"use client";

import { useState, useTransition } from "react";
import { wordCount, MIN_WORDS, MAX_WORDS } from "@/lib/english/rules";
import { getFeedback, type FeedbackState } from "../actions";

// The student's analysis and the AI's feedback. What they type stays in this browser tab:
// it's sent to the AI when they ask for feedback, and never saved.
export function WritingBox({ textId, criteria }: { textId: string; criteria: { key: string; title: string }[] }) {
  const [analysis, setAnalysis] = useState("");
  const [result, setResult] = useState<FeedbackState | null>(null);
  const [busy, startTransition] = useTransition();
  const words = wordCount(analysis);

  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">Your analysis</h2>
      <p className="mt-1 text-sm text-zinc-600">
        Write as you would in the exam: {MIN_WORDS} to {MAX_WORDS} words. It isn&apos;t saved, so copy it somewhere if you want to keep it.
      </p>
      <textarea
        value={analysis}
        onChange={(e) => setAnalysis(e.target.value)}
        rows={14}
        className="mt-3 w-full rounded-lg border border-zinc-300 p-3 text-base leading-relaxed"
        aria-label="Your analysis"
      />
      <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
        <span className="text-sm text-zinc-600">{words} words</span>
        <button
          type="button"
          disabled={busy || words < MIN_WORDS || words > MAX_WORDS}
          onClick={() => startTransition(async () => setResult(await getFeedback(textId, analysis)))}
          className="rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white disabled:opacity-50"
        >
          {busy ? "Reading your analysis…" : "Get feedback"}
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-500">Feedback comes from an AI, not a person. It never gives a mark.</p>

      {result && !result.ok && (
        <p role="status" className="mt-4 text-sm text-red-700">
          {result.message}
        </p>
      )}
      {result?.ok && result.feedback === null && (
        <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
          <p className="font-medium">Is everything OK?</p>
          <p className="mt-1">
            If something is worrying you, please talk to a parent, a mentor or another adult you trust. You can also call Kids Helpline on
            1800 55 1800 (free, any time) or Lifeline on 13 11 14. In an emergency, call 000.
          </p>
        </section>
      )}
      {result?.ok && result.feedback && (
        <section className="mt-6 flex flex-col gap-4" aria-live="polite">
          <h2 className="text-lg font-semibold">Feedback</h2>
          {result.feedback.overall && <p>{result.feedback.overall}</p>}
          {criteria.map((c) => {
            const f = result.feedback!.criteria.find((x) => x.key === c.key);
            if (!f || (!f.strength && !f.next_step)) return null;
            return (
              <div key={c.key} className="rounded-xl border border-zinc-200 p-4">
                <h3 className="font-medium">{c.title}</h3>
                {f.strength && (
                  <p className="mt-1 text-sm">
                    <span className="font-medium text-green-800">Working: </span>
                    {f.strength}
                  </p>
                )}
                {f.next_step && (
                  <p className="mt-1 text-sm">
                    <span className="font-medium text-amber-900">Next: </span>
                    {f.next_step}
                  </p>
                )}
              </div>
            );
          })}
          {result.feedback.try_next && (
            <p className="rounded-xl bg-zinc-50 p-4 text-sm">
              <span className="font-medium">Try next: </span>
              {result.feedback.try_next}
            </p>
          )}
        </section>
      )}
    </section>
  );
}
