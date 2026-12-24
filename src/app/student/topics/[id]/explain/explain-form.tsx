"use client";

import { startTransition, useActionState, useEffect, useRef } from "react";
import { EXPLAIN_MAX_CHARS } from "@/lib/explain/rules";
import { ActionBar, barPrimary } from "@/components/action-bar";
import { submitExplanation } from "./actions";

// `start` is the student's last try, so they can improve it. What they type is
// kept in this tab only, in case the page reloads (as in the quiz).
export function ExplainForm({ topicId, start }: { topicId: string; start: string }) {
  const [message, action, busy] = useActionState(submitExplanation, "");
  const box = useRef<HTMLTextAreaElement>(null);
  const sent = useRef(false);
  const key = `explain-draft-${topicId}`;

  function storage(job: (s: Storage) => void) {
    try {
      job(sessionStorage);
    } catch {
      // Storage can be switched off; the page still works without it.
    }
  }

  useEffect(() => {
    storage((s) => {
      const draft = s.getItem(key);
      if (draft && box.current) box.current.value = draft;
    });
    // Leaving the page after it was sent: the draft isn't needed any more.
    return () => {
      if (sent.current) storage((s) => s.removeItem(key));
    };
  }, [key]);

  return (
    <form
      // Submitted by hand (not action=) so React doesn't clear the text if the
      // check fails.
      onSubmit={(e) => {
        e.preventDefault();
        sent.current = true;
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-3"
    >
      <input type="hidden" name="objective_id" value={topicId} />
      <label className="flex flex-col gap-1 font-medium">
        Your explanation
        <textarea
          ref={box}
          name="explanation"
          defaultValue={start}
          rows={10}
          maxLength={EXPLAIN_MAX_CHARS}
          readOnly={busy}
          onChange={(e) => {
            sent.current = false;
            const text = e.target.value;
            storage((s) => s.setItem(key, text));
          }}
          className="rounded-lg border border-zinc-300 px-3 py-2.5 text-base font-normal"
        />
      </label>
      <ActionBar>
        {message && !busy && (
          <p role="alert" className="mb-2 text-sm text-red-700">
            {message}
          </p>
        )}
        <div className="flex">
          <button disabled={busy} className={barPrimary}>
            {busy ? "The AI is reading it…" : "Check my explanation"}
          </button>
        </div>
      </ActionBar>
    </form>
  );
}
