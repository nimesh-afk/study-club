"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import type { StudentQuestion } from "@/lib/checkpoint/service";
import { submitCheckpoint, type CheckpointState } from "./actions";
import { ExamLabel } from "@/components/exam-label";
import { QuestionFigure } from "@/components/question-figure";
import { Science } from "@/components/science";
import { useAnswerClock } from "@/components/use-answer-clock";

const initialState: CheckpointState = { message: "", isError: false };
// Phones close pages they think aren't being used. The answers so far are kept in
// this browser tab only (never sent anywhere), and cleared once the quiz is marked.
const draftKey = (attemptId: string) => `quiz:${attemptId}`;

function saveDraft(attemptId: string, form: HTMLFormElement) {
  const answers = [...new FormData(form)].filter(([name]) => name.startsWith("q_"));
  try {
    sessionStorage.setItem(draftKey(attemptId), JSON.stringify(Object.fromEntries(answers)));
  } catch {
    // Storage can be switched off; the quiz still works without it.
  }
}

function restoreDraft(attemptId: string, form: HTMLFormElement) {
  try {
    const answers: Record<string, string> = JSON.parse(sessionStorage.getItem(draftKey(attemptId)) ?? "{}");
    for (const field of form.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("[name^='q_']")) {
      const answer = answers[field.name];
      if (typeof answer !== "string") continue;
      if (field.type === "radio") (field as HTMLInputElement).checked = field.value === answer;
      else if (!field.value) field.value = answer;
    }
  } catch {
    // As above.
  }
}

const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-base outline-none focus:border-zinc-900";

export function QuizForm({
  attemptId,
  objectiveId,
  questions,
}: {
  attemptId: string;
  objectiveId: string;
  questions: StudentQuestion[];
}) {
  const [state, formAction, pending] = useActionState(submitCheckpoint, initialState);
  // Time goes to the question whose answer changes: reading and thinking come before that.
  const lap = useAnswerClock();
  const times = useRef(new Map<string, number>());
  const formRef = useRef<HTMLFormElement>(null);
  const sent = useRef(false);
  useEffect(() => {
    if (formRef.current) restoreDraft(attemptId, formRef.current);
    // After marking, this form is replaced by the results. If marking fails it stays.
    return () => {
      if (!sent.current) return;
      try {
        sessionStorage.removeItem(draftKey(attemptId));
      } catch {
        // As above.
      }
    };
  }, [attemptId]);
  return (
    <form
      ref={formRef}
      // Submitted by hand (not action=) so React doesn't clear the answers if
      // marking fails and the student needs to submit again.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        for (const [id, ms] of times.current) data.set(`t_${id}`, String(Math.round(ms)));
        sent.current = true;
        startTransition(() => formAction(data));
      }}
      onChange={(e) => {
        const name = (e.target as unknown as HTMLInputElement).name;
        if (!name?.startsWith("q_")) return;
        sent.current = false;
        saveDraft(attemptId, e.currentTarget);
        const id = name.slice(2);
        times.current.set(id, (times.current.get(id) ?? 0) + lap());
      }}
      className="flex flex-col gap-6"
    >
      <input type="hidden" name="attempt_id" value={attemptId} />
      <input type="hidden" name="objective_id" value={objectiveId} />
      {questions.map((q, i) => (
        <fieldset key={q.id} className="rounded-xl border border-zinc-200 p-4">
          <legend className="px-1 text-sm font-medium text-zinc-600">
            Question {i + 1} of {questions.length}
            {q.marks ? ` · ${q.marks} mark${q.marks > 1 ? "s" : ""}` : ""}
          </legend>
          <ExamLabel label={q.examLabel} />
          {q.context && <p className="mb-2 whitespace-pre-line text-zinc-700"><Science text={q.context} /></p>}
          <QuestionFigure url={q.figureUrl} />
          <p className="whitespace-pre-line font-medium"><Science text={q.stem} /></p>
          {q.kind === "mcq" && q.options && (
            <div className="mt-3 flex flex-col gap-2">
              {q.options.map((o) => (
                <label key={o.label} className="flex items-start gap-3 rounded-lg border border-zinc-200 p-3">
                  <input type="radio" name={`q_${q.id}`} value={o.label} required className="mt-1" />
                  <span>
                    <span className="font-medium">{o.label}.</span> <Science text={o.text} />
                  </span>
                </label>
              ))}
            </div>
          )}
          {q.kind === "numeric" && (
            <label className="mt-3 flex flex-col gap-1 text-sm">
              Your answer (a number{q.unit && <>, in <Science text={q.unit} /></>}; e.g. 0.025, -3/8 or 2.5 x 10^-2)
              {/* Not "decimal": the iPhone number pad has no minus sign, slash or ^. */}
              <input name={`q_${q.id}`} inputMode="text" autoComplete="off" required className={inputClass} />
            </label>
          )}
          {q.kind === "short" && (
            <label className="mt-3 flex flex-col gap-1 text-sm">
              Your answer
              <textarea name={`q_${q.id}`} rows={3} maxLength={3000} required className={inputClass} />
            </label>
          )}
        </fieldset>
      ))}
      <button
        type="submit"
        disabled={pending}
        className="self-start rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white disabled:opacity-50"
      >
        {pending ? "Marking…" : "Submit answers"}
      </button>
      {state.message && (
        <p role="status" className={state.isError ? "text-red-700" : "text-green-700"}>
          {state.message}
        </p>
      )}
    </form>
  );
}
