"use client";

import { useActionState } from "react";
import { WAITLIST_SUBJECTS } from "@/lib/marketing/config";
import { answerJoinRequest, type InviteState } from "./actions";

export type Waiting = { id: string; display_name: string; email: string; year_level: number; subjects: string[]; by: string; on: string };
const start: InviteState = { message: "", isError: false };

// Friends who asked to join with a student's link. Nobody gets in until an admin says yes.
export function JoinRequests({ waiting }: { waiting: Waiting[] }) {
  const [state, action, pending] = useActionState(answerJoinRequest, start);
  if (waiting.length === 0 && !state.message) return null;
  return (
    <section className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
      <h2 className="text-lg font-semibold">Asking to join ({waiting.length})</h2>
      <p className="mt-1 text-sm text-zinc-700">
        They say they&apos;re 16 or over. Only say yes if you or the student who invited them knows who they are.
      </p>
      {state.message && (
        <p role="status" className={`mt-3 text-sm ${state.isError ? "text-red-700" : "text-green-800"}`}>
          {state.message}
        </p>
      )}
      <ul className="mt-3 divide-y divide-amber-200">
        {waiting.map((w) => (
          <li key={w.id} className="py-3">
            <p className="font-medium">
              {w.display_name} <span className="font-normal text-zinc-600">· Year {w.year_level}</span>
            </p>
            <p className="text-sm break-words">{w.email}</p>
            <p className="text-sm text-zinc-700">
              {w.subjects.map((c) => WAITLIST_SUBJECTS.find((s) => s.code === c)?.name ?? c).join(", ")}
            </p>
            <p className="text-sm text-zinc-600">
              Invited by {w.by}, {w.on}
            </p>
            <form action={action} className="mt-2 flex gap-2">
              <input type="hidden" name="id" value={w.id} />
              <button name="answer" value="yes" disabled={pending} className="min-h-11 rounded-lg bg-zinc-900 px-4 font-medium text-white disabled:opacity-50">
                Let them in
              </button>
              <button name="answer" value="no" disabled={pending} className="min-h-11 rounded-lg border border-zinc-300 bg-white px-4 disabled:opacity-50">
                No
              </button>
            </form>
          </li>
        ))}
      </ul>
    </section>
  );
}
