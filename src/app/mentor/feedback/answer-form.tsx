"use client";

import { startTransition, useActionState } from "react";
import { REPLY_MAX_CHARS, STATUSES, STATUS_LABEL, type FeedbackStatus } from "@/lib/feedback";
import { answerFeedback } from "./actions";

export function AnswerForm({ id, status, reply }: { id: string; status: FeedbackStatus; reply: string | null }) {
  const [message, action, busy] = useActionState(answerFeedback, "");
  return (
    <form
      // Submitted by hand (not action=) so React doesn't clear the form.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="mt-3 flex flex-col gap-2"
    >
      <input type="hidden" name="id" value={id} />
      <textarea
        name="reply"
        aria-label="Your reply"
        defaultValue={reply ?? ""}
        rows={2}
        maxLength={REPLY_MAX_CHARS}
        placeholder="Your reply (optional)"
        className="rounded-lg border border-zinc-300 px-3 py-2 text-base"
      />
      <div className="flex gap-2">
        <select
          name="status"
          aria-label="Status"
          defaultValue={status}
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-base"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_LABEL[s]}
            </option>
          ))}
        </select>
        <button disabled={busy} className="rounded-lg bg-zinc-900 px-4 py-2 font-medium text-white disabled:opacity-50">
          {busy ? "Saving…" : "Save"}
        </button>
      </div>
      {message && !busy && (
        <p role="status" className="text-sm text-zinc-600">
          {message}
        </p>
      )}
    </form>
  );
}
