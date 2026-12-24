"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { Revealed, ReviewQuestion } from "@/lib/srs/service";
import type { AnswerCheck } from "@/lib/review-check/rules";
import { answerCard, checkWithAi, rateCard, showAnswer } from "./actions";
import { ActionBar, barPlain, barPrimary } from "@/components/action-bar";
import { AiCheckResult } from "@/components/ai-check-result";
import { AnswerBox } from "@/components/answer-box";
import { FlagQuestion } from "@/components/flag-question";
import { ExamLabel } from "@/components/exam-label";
import { QuestionFigure } from "@/components/question-figure";
import { Science } from "@/components/science";
import { useAnswerClock } from "@/components/use-answer-clock";

const inputClass =
  "w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-base outline-none focus:border-zinc-900";

const RATINGS = [
  { value: "again", label: "Again", hint: "Didn't know it", style: "border-red-300 text-red-800" },
  { value: "hard", label: "Hard", hint: "Got some", style: "border-amber-300 text-amber-900" },
  { value: "good", label: "Good", hint: "Got it", style: "border-green-300 text-green-800" },
  { value: "easy", label: "Easy", hint: "Too easy", style: "border-blue-300 text-blue-800" },
] as const;

// One review card. MCQ and numeric: answer → marked by the app.
// Written: think or type an answer → see the model answer, or have the AI check
// yours first → rate yourself. A typed answer is never saved, and only leaves the
// browser if the student presses "Check with AI".
// aiCheck: the student's tier includes "Check with AI".
export function ReviewCard({
  question,
  subjectCode,
  aiCheck,
}: {
  question: ReviewQuestion;
  subjectCode: string;
  aiCheck: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [revealed, setRevealed] = useState<Revealed | null>(null);
  const [correct, setCorrect] = useState<boolean | null>(null);
  const [rated, setRated] = useState(false);
  const [message, setMessage] = useState("");
  const [check, setCheck] = useState<AnswerCheck | null>(null);
  const [checking, setChecking] = useState(false);
  // Something in the answer worried the AI: help comes first, the answer waits.
  const [care, setCare] = useState(false);
  // From seeing the question to pressing "Check" or "Show the answer".
  const lap = useAnswerClock();
  const answerMs = useRef<number | null>(null);
  // The result can open below the edge of a phone screen: bring it into view.
  const resultRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (revealed) resultRef.current?.scrollIntoView({ block: check || care ? "start" : "nearest", behavior: "smooth" });
  }, [revealed, check, care]);
  // After "Next card" a phone is still scrolled down to the last result: go back up
  // so the new question is read from its start.
  const cardRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const card = cardRef.current;
    if (card && card.getBoundingClientRect().top < 0) card.scrollIntoView({ block: "start" });
  }, []);
  const formId = `answer-${question.cardId}`;
  const written = question.kind === "short" || question.kind === "extended";

  function next() {
    startTransition(() => router.refresh());
  }

  function fail(text: string) {
    setMessage(text);
    setTimeout(next, 1200);
  }

  function submitAuto(form: HTMLFormElement) {
    const response = String(new FormData(form).get("response") ?? "");
    const ms = lap();
    startTransition(async () => {
      const result = await answerCard(question.cardId, question.reps, response, ms);
      if (!result.ok) return fail(result.message);
      setCorrect(result.value.correct);
      setRevealed(result.value.revealed);
      setRated(true);
    });
  }

  function reveal() {
    answerMs.current ??= lap();
    startTransition(async () => {
      const result = await showAnswer(question.cardId, question.reps);
      if (!result.ok) return fail(result.message);
      setRevealed(result.value);
    });
  }

  function askAi() {
    const text = cardRef.current?.querySelector("textarea")?.value ?? "";
    if (!text.trim()) return setMessage("Write your answer first, then the AI can check it.");
    answerMs.current ??= lap();
    setMessage("");
    setChecking(true);
    startTransition(async () => {
      try {
        const result = await checkWithAi(question.cardId, question.reps, text);
        if (!result.ok) return result.stay ? setMessage(result.message) : fail(result.message);
        setCheck(result.check);
        setCare(result.check === null);
        setRevealed(result.revealed);
      } catch {
        setMessage("The connection dropped. Your answer is still here: try again.");
      } finally {
        setChecking(false);
      }
    });
  }

  function rate(rating: string) {
    startTransition(async () => {
      const result = await rateCard(question.cardId, question.reps, rating, answerMs.current);
      if (!result.ok) return fail(result.message);
      // Straight on to the next card.
      router.refresh();
      setRated(true);
    });
  }

  return (
    <div ref={cardRef} className="flex scroll-mt-4 flex-col gap-4">
      <section className="sm:rounded-xl sm:border sm:border-zinc-200 sm:p-4">
        <FlagQuestion questionId={question.questionId} place="review" answerShown={revealed !== null} />
        <p className="text-sm text-zinc-600">
          {question.topicTitle}
          {question.marks ? ` · ${question.marks} mark${question.marks > 1 ? "s" : ""}` : ""}
        </p>
        <div className="mt-2"><ExamLabel label={question.examLabel} /></div>
        {question.context && <p className="mt-2 whitespace-pre-line text-zinc-700"><Science text={question.context} /></p>}
        <QuestionFigure url={question.figureUrl} />
        <p className="mt-2 whitespace-pre-line font-medium"><Science text={question.stem} /></p>

        {!written && (
          <form
            id={formId}
            onSubmit={(e) => {
              e.preventDefault();
              if (!rated) submitAuto(e.currentTarget);
            }}
            className="mt-3 flex flex-col gap-3"
          >
            {question.kind === "mcq" && question.options && (
              <div className="flex flex-col gap-2">
                {question.options.map((o) => (
                  <label key={o.label} className="flex items-start gap-3 rounded-lg border border-zinc-300 p-3 has-checked:border-zinc-900 has-checked:bg-zinc-100">
                    <input type="radio" name="response" value={o.label} required disabled={rated} className="mt-0.5" />
                    <span>
                      <span className="font-medium">{o.label}.</span> <Science text={o.text} />
                    </span>
                  </label>
                ))}
              </div>
            )}
            {question.kind === "numeric" && (
              <label className="flex flex-col gap-1 text-sm">
                Your answer (a number{question.unit && <>, in <Science text={question.unit} /></>}; e.g. 0.025, -3/8 or 2.5 x 10^-2)
                {/* Not "decimal": the iPhone number pad has no minus sign, slash or ^. */}
                <input name="response" inputMode="text" enterKeyHint="go" autoComplete="off" autoCapitalize="off" autoCorrect="off" spellCheck={false} required disabled={rated} className={inputClass} />
              </label>
            )}
          </form>
        )}

        {written && (
          <div className="mt-3 flex flex-col gap-3">
            <AnswerBox
              label={revealed ? "Your answer" : "Your answer (write it here or in your head; it isn't saved)"}
              subjectCode={subjectCode}
              rows={4}
              readOnly={!!revealed || checking}
            />
            {!revealed && aiCheck && (
              <p className="text-sm text-zinc-600">
                Check with AI sends your answer to an AI, not a person. Please leave out names and anything personal.
              </p>
            )}
          </div>
        )}
      </section>

      {revealed && !written && (
        <section
          ref={resultRef}
          className={`scroll-mb-24 rounded-xl p-4 ${correct ? "border border-green-200 bg-green-50" : "border border-amber-200 bg-amber-50"}`}
        >
          <p className="font-semibold">{correct ? "Correct" : "Not quite"}</p>
          {!correct && (
            <p className="mt-1 text-sm">
              <span className="text-zinc-600">Answer:</span> <Science text={revealed.correctAnswer} />
            </p>
          )}
          {revealed.modelAnswer && revealed.modelAnswer !== revealed.correctAnswer && (
            <p className="mt-1 whitespace-pre-line text-sm text-zinc-700"><Science text={revealed.modelAnswer} /></p>
          )}
          <p className="mt-2 text-sm text-zinc-600">
            {correct ? "This card comes back in a while." : "This card comes back soon so you can try again."}
          </p>
        </section>
      )}

      {care && (
        <section ref={resultRef} className="scroll-mt-4 rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm">
          <p className="font-medium">Is everything OK?</p>
          <p className="mt-1">
            If something is worrying you, please talk to a parent, a mentor or another adult you trust. You can also
            call Kids Helpline on 1800 55 1800 (free, any time) or Lifeline on 13 11 14. In an emergency, call 000.
          </p>
          <button
            type="button"
            onClick={() => setCare(false)}
            className="mt-3 rounded-lg border border-blue-300 bg-white px-4 py-2.5 font-medium"
          >
            Carry on when you&apos;re ready
          </button>
        </section>
      )}

      {check && (
        <section ref={resultRef} className="scroll-mt-4 rounded-xl border border-zinc-200 p-4">
          <AiCheckResult check={check} />
        </section>
      )}

      {revealed && written && !care && (
        <section ref={check ? undefined : resultRef} className="scroll-mt-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4">
          <p className="font-semibold">Model answer</p>
          {revealed.modelAnswer && <p className="mt-1 whitespace-pre-line text-sm"><Science text={revealed.modelAnswer} /></p>}
          {/* The AI's check already lists the marking points. */}
          {!check && revealed.markingPoints.length > 0 && (
            <>
              <p className="mt-3 text-sm font-medium">Marking points</p>
              <ul className="mt-1 list-disc pl-5 text-sm">
                {revealed.markingPoints.map((m) => (
                  <li key={m}><Science text={m} /></li>
                ))}
              </ul>
            </>
          )}
        </section>
      )}

      {/* The next thing to press, always at the bottom of a phone screen. */}
      {!(written && care) && (
        <ActionBar>
          {message && <p role="status" className="mb-2 text-sm text-zinc-700">{message}</p>}
          {!written && (
            <div className="flex">
              {revealed ? (
                <button key="next" type="button" onClick={next} disabled={pending} className={barPrimary}>
                  Next card
                </button>
              ) : (
                <button key="check" form={formId} disabled={pending || rated} className={barPrimary}>
                  {pending ? "Checking…" : "Check"}
                </button>
              )}
            </div>
          )}
          {written && !revealed && (
            <div className="flex gap-3">
              <button type="button" onClick={reveal} disabled={pending} className={aiCheck ? barPlain : barPrimary}>
                {pending && !checking ? "Loading…" : "Show the answer"}
              </button>
              {aiCheck && (
                <button type="button" onClick={askAi} disabled={pending} className={barPrimary}>
                  {checking ? "The AI is reading…" : "Check with AI"}
                </button>
              )}
            </div>
          )}
          {written && revealed && (
            <>
            <p className="text-sm font-medium">How did you go?</p>
            {check && (
              <p className="text-sm text-zinc-600">
                The AI suggests <strong>{RATINGS.find((r) => r.value === check.suggested)?.label}</strong>. You decide.
              </p>
            )}
            <div className="mt-2 grid grid-cols-4 gap-2">
              {RATINGS.map((r) => (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => rate(r.value)}
                  disabled={pending || rated}
                  className={`rounded-lg border bg-white px-1 py-2 text-center sm:px-3 sm:text-left disabled:opacity-50 ${r.style} ${check?.suggested === r.value ? "ring-2 ring-zinc-900" : ""}`}
                >
                  <span className="block font-medium">{r.label}</span>
                  <span className="block text-xs leading-tight">{r.hint}</span>
                </button>
              ))}
            </div>
            </>
          )}
        </ActionBar>
      )}
    </div>
  );
}
