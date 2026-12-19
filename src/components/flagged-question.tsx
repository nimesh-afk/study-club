"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { decideFlags } from "@/app/mentor/flags/actions";
import { ExamLabel } from "@/components/exam-label";
import { Science } from "@/components/science";
import { FLAG_NOTE_MAX, REASONS, type FlagReason } from "@/lib/flags/rules";

export type FlaggedQuestion = {
  id: string;
  stem: string;
  context: string | null;
  kind: string;
  options: { label: string; text: string }[] | null;
  answer: { correct_option?: string; value?: number; unit?: string; model_answer?: string; ai_suggested?: boolean };
  examLabel: string | null; // past exam questions only (CLAUDE.md 9)
  subject: string;
  topic: string;
  flags: { id: string; student: string; reason: FlagReason; note: string | null; date: string; theirAnswer: string | null }[];
};

// One flagged question for a mentor: what it says, what students said, and the decision.
// `canFix`: only an admin can edit the question.
export function FlaggedQuestionCard({ question: q, canFix }: { question: FlaggedQuestion; canFix: boolean }) {
  const [reply, setReply] = useState("");
  const [done, setDone] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, startTransition] = useTransition();
  const { answer } = q;

  function decide(fixed: boolean) {
    startTransition(async () => {
      const saved = await decideFlags(q.flags.map((f) => f.id), fixed, reply).catch(() => false);
      if (saved) setDone(fixed ? "Marked as fixed." : "Marked as no change needed.");
      else setProblem("That didn't save. Please try again.");
    });
  }

  const optionText = (label: string) => {
    const option = q.options?.find((o) => o.label.toLowerCase() === label.trim().toLowerCase());
    return option ? `${option.label}. ${option.text}` : label;
  };

  if (done)
    return (
      <li role="status" className="rounded-xl border border-green-200 bg-green-50 p-4">
        {done} The student can see it in Your feedback.
      </li>
    );
  return (
    <li className="rounded-xl border border-zinc-200 p-4">
      <p className="text-sm text-zinc-600">
        {q.subject} · {q.topic}
      </p>
      <div className="mt-2">
        <ExamLabel label={q.examLabel} />
      </div>
      {q.context && (
        <p className="mt-2 whitespace-pre-line text-zinc-700">
          <Science text={q.context} />
        </p>
      )}
      <p className="mt-2 font-medium whitespace-pre-line">
        <Science text={q.stem} />
      </p>
      {q.options && (
        <ul className="mt-2 text-sm">
          {q.options.map((o) => (
            <li key={o.label}>
              {o.label}. <Science text={o.text} />
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 text-sm">
        <span className="text-zinc-600">Saved answer{answer.ai_suggested ? " (worked out by AI, not from a marking guide)" : ""}:</span>{" "}
        <Science
          text={
            q.kind === "mcq"
              ? optionText(answer.correct_option ?? "")
              : q.kind === "numeric"
                ? `${answer.value ?? ""} ${answer.unit ?? ""}`.trim()
                : (answer.model_answer ?? "")
          }
        />
      </div>

      <ul className="mt-3 flex flex-col gap-2">
        {q.flags.map((f) => (
          <li key={f.id} className="rounded-lg bg-amber-50 p-3 text-sm break-words">
            <p>
              <strong>{REASONS[f.reason]}</strong> · {f.student} · {f.date}
            </p>
            {f.note && <p className="mt-1 whitespace-pre-wrap">{f.note}</p>}
            {f.theirAnswer !== null && (
              <p className="mt-1">
                <span className="text-zinc-600">Their quiz answer:</span> {q.kind === "mcq" ? optionText(f.theirAnswer) : f.theirAnswer || "(blank)"}
              </p>
            )}
          </li>
        ))}
      </ul>

      <textarea
        aria-label="Reply to the student"
        value={reply}
        onChange={(e) => setReply(e.target.value)}
        rows={2}
        maxLength={FLAG_NOTE_MAX}
        placeholder="Reply to the student (optional)"
        className="mt-3 w-full rounded-lg border border-zinc-300 px-3 py-2 text-base"
      />
      {problem && (
        <p role="alert" className="mt-1 text-sm text-red-700">
          {problem}
        </p>
      )}
      <div className="mt-2 flex flex-wrap gap-2">
        {canFix && (
          <>
            <Link href={`/mentor/questions/${q.id}`} className="rounded-lg border border-zinc-300 px-4 py-2.5 font-medium">
              Edit question
            </Link>
            <button type="button" disabled={busy} onClick={() => decide(true)} className="rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white disabled:opacity-50">
              I&apos;ve fixed it
            </button>
          </>
        )}
        <button type="button" disabled={busy} onClick={() => decide(false)} className="rounded-lg border border-zinc-300 px-4 py-2.5 font-medium disabled:opacity-50">
          No change needed
        </button>
      </div>
    </li>
  );
}
