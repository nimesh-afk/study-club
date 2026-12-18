"use client";

import { useState, useTransition } from "react";
import { flagQuestion } from "@/app/student/flag-actions";
import { FLAG_NOTE_MAX, REASONS, reasonsFor, type FlagPlace, type FlagReason } from "@/lib/flags/rules";

// The flag in the top corner of each question in the quiz, its results and the daily
// review. Tap it to say what's wrong. Put it first in the question's card: it floats right.
// It can sit inside the quiz's form: nothing here has a name, so it's never sent as an answer.
export function FlagQuestion({ questionId, place, answerShown }: { questionId: string; place: FlagPlace; answerShown: boolean }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState<FlagReason | null>(null);
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, startTransition] = useTransition();

  if (sent)
    return (
      <p role="status" className="mb-3 flex items-start gap-2 text-sm text-green-800">
        <FlagIcon filled />
        Flagged, thanks. A mentor will check it, and the answer will show in Your feedback.
      </p>
    );
  if (!open)
    return (
      <button
        type="button"
        aria-label="Flag this question"
        title="Flag this question"
        onClick={() => setOpen(true)}
        // Big enough to tap, without pushing the question down.
        className="float-right -mt-2 -mr-2 ml-2 flex h-11 w-11 items-center justify-center rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
      >
        <FlagIcon />
      </button>
    );

  function send() {
    if (!reason) return setMessage("Please choose what's wrong.");
    startTransition(async () => {
      // A lost connection must not break the quiz underneath.
      const result = await flagQuestion({ questionId, reason, note, place }).catch(() => ({
        ok: false as const,
        message: "It didn't send. Check your connection and try again.",
      }));
      if (result.ok) setSent(true);
      else setMessage(result.message);
    });
  }

  return (
    <div role="group" aria-label="Flag this question" className="mb-4 rounded-lg bg-zinc-50 p-3 text-sm">
      <p className="font-medium">What&apos;s wrong with this question?</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {reasonsFor(answerShown).map((r) => (
          <button
            key={r}
            type="button"
            aria-pressed={reason === r}
            onClick={() => {
              setReason(r);
              setMessage("");
            }}
            className={`rounded-full border px-3 py-2 ${reason === r ? "border-zinc-900 bg-zinc-900 text-white" : "border-zinc-300 bg-white"}`}
          >
            {REASONS[r]}
          </button>
        ))}
      </div>
      <textarea
        aria-label="Tell us more"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        rows={2}
        maxLength={FLAG_NOTE_MAX}
        readOnly={busy}
        placeholder={reason === "other" ? "What's wrong?" : "Tell us more (optional)"}
        className="mt-2 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base outline-none focus:border-zinc-900"
      />
      {message && (
        <p role="alert" className="mt-1 text-red-700">
          {message}
        </p>
      )}
      <div className="mt-2 flex gap-3">
        <button type="button" onClick={send} disabled={busy} className="rounded-lg bg-zinc-900 px-3 py-2 font-medium text-white disabled:opacity-50">
          {busy ? "Sending…" : "Send flag"}
        </button>
        <button type="button" onClick={() => setOpen(false)} disabled={busy} className="px-1 py-2 text-zinc-600">
          Cancel
        </button>
      </div>
      <p className="mt-2 text-xs text-zinc-600">
        Flagging doesn&apos;t change your score, and it isn&apos;t read straight away. If you&apos;re upset or don&apos;t feel safe,
        tell an adult you trust or call Kids Helpline on 1800 55 1800.
      </p>
    </div>
  );
}

export function FlagIcon({ filled = false }: { filled?: boolean }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="h-5 w-5 shrink-0">
      <path
        d="M5 21V4m0 0c4-2.5 8 2.5 14 0v10c-6 2.5-10-2.5-14 0"
        fill={filled ? "currentColor" : "none"}
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
