"use client";

import { startTransition, useActionState } from "react";
import { leaveMentorWaitlist } from "../actions";

export function LeaveForm() {
  const [state, action, busy] = useActionState(leaveMentorWaitlist, { done: false, message: "" });
  if (state.done)
    return (
      <p role="status" className="rounded-lg bg-green-50 p-4">
        If that email was on the waitlist, it&apos;s been deleted with everything else you told us. We won&apos;t email it again.
      </p>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}
      className="flex flex-col gap-4"
    >
      <label className="font-medium">
        The email you joined with
        <input
          type="email"
          name="email"
          required
          autoComplete="email"
          maxLength={200}
          className="mt-1 block min-h-12 w-full rounded-lg border border-zinc-300 px-3 text-base"
        />
      </label>
      <button disabled={busy} className="min-h-12 rounded-lg bg-zinc-900 px-5 font-medium text-white disabled:opacity-50">
        {busy ? "Leaving the waitlist…" : "Leave the waitlist"}
      </button>
      {state.message && !busy && (
        <p role="alert" className="text-red-700">
          {state.message}
        </p>
      )}
    </form>
  );
}
