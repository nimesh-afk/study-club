"use client";

import { useActionState } from "react";
import { updateLinks, type InviteState } from "./actions";

const initialState: InviteState = { message: "", isError: false };

// Changes which parents and mentors can see a student.
export function LinksForm({
  studentId,
  adults,
  linked,
}: {
  studentId: string;
  adults: { id: string; display_name: string; role: string }[];
  linked: string[];
}) {
  const [state, formAction, pending] = useActionState(updateLinks, initialState);
  return (
    <details className="mt-1 text-sm">
      <summary className="cursor-pointer text-zinc-600 underline">Change parents and mentors</summary>
      {/* key: show the saved ticks again after saving. */}
      <form key={linked.join()} action={formAction} className="mt-2 flex flex-col gap-3 rounded-lg border border-zinc-200 p-3">
        <input type="hidden" name="student_id" value={studentId} />
        {adults.length === 0 && <p className="text-zinc-600">Add a parent or mentor first.</p>}
        {adults.map((a) => (
          <label key={a.id} className="flex items-center gap-2">
            <input type="checkbox" name="link_ids" value={a.id} defaultChecked={linked.includes(a.id)} />
            {a.display_name}
            <span className="text-zinc-500">({a.role})</span>
          </label>
        ))}
        <p className="text-zinc-600">
          Only people ticked here can see this student. Unticking someone ends their access straight away.
        </p>
        <button disabled={pending} className="self-start rounded-lg border border-zinc-300 px-3 py-1.5 font-medium disabled:opacity-50">
          {pending ? "Saving…" : "Save"}
        </button>
      </form>
      {state.message && (
        <p aria-live="polite" className={`mt-1 ${state.isError ? "text-red-700" : "text-green-800"}`}>
          {state.message}
        </p>
      )}
    </details>
  );
}
