"use client";

import { startTransition, useActionState, useEffect, useRef, useState } from "react";
import type { StudentQuestion } from "@/lib/checkpoint/service";
import { submitCheckpoint, type CheckpointState } from "./actions";
import { ActionBar, barPlain, barPrimary } from "@/components/action-bar";
import { AnswerBox } from "@/components/answer-box";
import { FlagQuestion } from "@/components/flag-question";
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
      else if (!field.value) {
        field.value = answer;
        field.dispatchEvent(new Event("input", { bubbles: true })); // for the preview in AnswerBox
      }
    }
  } catch {
    // As above.
  }
}

const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-base outline-none focus:border-zinc-900";

// One question on screen at a time. They all stay in one form (the others are only
// hidden), so going back keeps the answers and everything is marked together at the end.
export function QuizForm({
  attemptId,
  objectiveId,
  subjectCode,
  questions,
}: {
  attemptId: string;
  objectiveId: string;
  subjectCode: string;
  questions: StudentQuestion[];
}) {
  const [state, formAction, pending] = useActionState(submitCheckpoint, initialState);
  const [step, setStep] = useState(0);
  const [answered, setAnswered] = useState<ReadonlySet<string>>(new Set());
  const [gap, setGap] = useState(""); // which questions still need an answer
  const lap = useAnswerClock();
  const times = useRef(new Map<string, number>());
  const formRef = useRef<HTMLFormElement>(null);
  const sent = useRef(false);
  const last = questions.length - 1;

  function answeredNow(form: HTMLFormElement): Set<string> {
    const data = new FormData(form);
    return new Set(questions.filter((q) => String(data.get(`q_${q.id}`) ?? "").trim()).map((q) => q.id));
  }

  useEffect(() => {
    const form = formRef.current;
    // After the page reloads: put the answers back and carry on at the first question without one.
    const frame = requestAnimationFrame(() => {
      if (!form) return;
      restoreDraft(attemptId, form);
      const done = answeredNow(form);
      if (done.size === 0) return;
      setAnswered(done);
      const next = questions.findIndex((q) => !done.has(q.id));
      setStep(next === -1 ? questions.length - 1 : next);
    });
    // After marking, this form is replaced by the results. If marking fails it stays.
    return () => {
      cancelAnimationFrame(frame);
      if (!sent.current) return;
      try {
        sessionStorage.removeItem(draftKey(attemptId));
      } catch {
        // As above.
      }
    };
    // Once per attempt: `questions` is a new list on every render from the server.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attemptId]);

  // The time since the last move belongs to the question that was on screen.
  function saveTime() {
    const id = questions[step].id;
    times.current.set(id, (times.current.get(id) ?? 0) + lap());
  }

  function goTo(next: number) {
    if (next === step) return;
    saveTime();
    setStep(next);
    // Start at the top of the new question, for eyes and for screen readers.
    requestAnimationFrame(() => {
      const form = formRef.current;
      if (form && form.getBoundingClientRect().top < 0) form.scrollIntoView({ block: "start" });
      form?.querySelector<HTMLElement>("fieldset:not([hidden]) legend")?.focus({ preventScroll: true });
    });
  }

  return (
    <form
      ref={formRef}
      // Checked below instead: the browser can't point at an empty box on a hidden question.
      noValidate
      // Submitted by hand (not action=) so React doesn't clear the answers if
      // marking fails and the student needs to submit again.
      onSubmit={(e) => {
        e.preventDefault();
        if (pending) return;
        if (step < last) return goTo(step + 1); // "Next", or Enter in a number box
        const done = answeredNow(e.currentTarget);
        const empty = questions.flatMap((q, i) => (done.has(q.id) ? [] : [i]));
        if (empty.length > 0) {
          setGap(`Still to answer: question ${empty.map((i) => i + 1).join(", ")}.`);
          return goTo(empty[0]);
        }
        saveTime();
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
        setAnswered(answeredNow(e.currentTarget));
        setGap("");
      }}
      className="flex scroll-mt-2 flex-col gap-4"
    >
      <input type="hidden" name="attempt_id" value={attemptId} />
      <input type="hidden" name="objective_id" value={objectiveId} />

      <nav aria-label="Questions" className="flex sm:gap-1.5">
        {questions.map((q, i) => {
          const done = answered.has(q.id);
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => goTo(i)}
              disabled={pending}
              aria-current={i === step ? "step" : undefined}
              aria-label={`Question ${i + 1}${done ? ", answered" : ""}`}
              // The whole width of a phone is shared out, so the space around each circle can be tapped too.
              className="flex h-11 max-w-14 flex-1 items-center justify-center sm:w-9 sm:flex-none"
            >
              <span
                className={`flex h-8 w-8 items-center justify-center rounded-full border text-sm font-medium sm:h-9 sm:w-9 ${
                  done ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 text-zinc-700"
                } ${i === step ? "ring-2 ring-zinc-900 ring-offset-2" : ""}`}
              >
                {i + 1}
              </span>
            </button>
          );
        })}
      </nav>

      {questions.map((q, i) => (
        <fieldset key={q.id} hidden={i !== step} className="min-w-0 sm:rounded-xl sm:border sm:border-zinc-200 sm:p-4">
          <legend tabIndex={-1} className="text-sm font-medium text-zinc-600 outline-none sm:px-1">
            Question {i + 1} of {questions.length}
            {q.marks ? ` · ${q.marks} mark${q.marks > 1 ? "s" : ""}` : ""}
          </legend>
          <FlagQuestion questionId={q.id} place="quiz" answerShown={false} />
          <ExamLabel label={q.examLabel} />
          {q.context && <p className="mb-2 whitespace-pre-line text-zinc-700"><Science text={q.context} /></p>}
          <QuestionFigure url={q.figureUrl} />
          <p className="whitespace-pre-line font-medium"><Science text={q.stem} /></p>
          {q.kind === "mcq" && q.options && (
            <div className="mt-3 flex flex-col gap-2">
              {q.options.map((o) => (
                <label
                  key={o.label}
                  className="flex items-start gap-3 rounded-lg border border-zinc-300 p-3 has-checked:border-zinc-900 has-checked:bg-zinc-100"
                >
                  <input type="radio" name={`q_${q.id}`} value={o.label} className="mt-0.5" />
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
              <input name={`q_${q.id}`} inputMode="text" enterKeyHint={i < last ? "next" : "send"} autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} className={inputClass} />
            </label>
          )}
          {q.kind === "short" && (
            <div className="mt-3">
              <AnswerBox label="Your answer" subjectCode={subjectCode} name={`q_${q.id}`} rows={3} />
            </div>
          )}
        </fieldset>
      ))}

      <ActionBar>
        {gap && (
          <p role="alert" className="mb-2 text-sm text-red-700">
            {gap}
          </p>
        )}
        {state.message && (
          <p role="status" className={`mb-2 text-sm ${state.isError ? "text-red-700" : "text-green-700"}`}>
            {state.message}
          </p>
        )}
        <div className="flex gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={pending}
              className={barPlain}
            >
              Back
            </button>
          )}
          <button
            type="submit"
            disabled={pending}
            className={barPrimary}
          >
            {pending ? "Marking…" : step < last ? "Next" : "Submit answers"}
          </button>
        </div>
      </ActionBar>
    </form>
  );
}
