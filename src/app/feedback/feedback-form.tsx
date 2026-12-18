"use client";

import { startTransition, useActionState, useState } from "react";
import { FEEDBACK_MAX_CHARS } from "@/lib/feedback";
import { sendFeedback, type FeedbackState } from "./actions";

const START: FeedbackState = { message: "", sent: false };

export function FeedbackForm({ areas, startArea }: { areas: string[]; startArea: string }) {
  const [text, setText] = useState("");
  const [state, action, busy] = useActionState(async (previous: FeedbackState, data: FormData) => {
    const next = await sendFeedback(previous, data);
    if (next.sent) setText("");
    return next;
  }, START);

  return (
    <form
      // Submitted by hand (not action=) so React doesn't clear the form if sending fails.
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-4"
    >
      <label className="flex flex-col gap-1 font-medium">
        Which part of the app?
        <select
          name="area"
          defaultValue={startArea}
          className="rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-base font-normal"
        >
          {areas.map((area) => (
            <option key={area}>{area}</option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 font-medium">
        Your suggestion
        <textarea
          name="body"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={5}
          maxLength={FEEDBACK_MAX_CHARS}
          readOnly={busy}
          placeholder="What would you change, add or fix?"
          className="rounded-lg border border-zinc-300 px-3 py-2.5 text-base font-normal"
        />
      </label>
      <button
        disabled={busy}
        className="self-start rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white disabled:opacity-50"
      >
        {busy ? "Sending…" : "Send"}
      </button>
      {state.message && !busy && (
        <p role="status" className={`text-sm ${state.sent ? "text-green-800" : "text-red-700"}`}>
          {state.message}
        </p>
      )}
    </form>
  );
}
