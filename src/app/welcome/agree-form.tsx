"use client";

import { useActionState } from "react";
import { agree, type AgreeState } from "./actions";

const start: AgreeState = { message: "" };

export function AgreeForm() {
  const [state, action, pending] = useActionState(agree, start);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex min-h-11 items-start gap-3 rounded-lg border border-zinc-300 p-4">
        <input type="checkbox" name="sixteen" value="yes" className="mt-0.5 h-5 w-5 shrink-0" />
        <span>I&apos;m 16 or over, and I agree to Study Club keeping and using my information like this, and to the terms of use.</span>
      </label>
      {state.message && (
        <p role="alert" className="text-red-700">
          {state.message}
        </p>
      )}
      <button type="submit" disabled={pending} className="min-h-12 rounded-lg bg-zinc-900 px-6 font-medium text-white disabled:opacity-50">
        {pending ? "Saving…" : "I agree, let's start"}
      </button>
    </form>
  );
}
