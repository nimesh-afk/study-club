"use client";

import { useActionState } from "react";
import { closeDeletionRequest, deletePerson, type InviteState } from "./actions";

const initialState: InviteState = { message: "", isError: false };

// Deletes a student's or parent's account for good. `request` is set when a parent asked for it.
export function DeleteForm({
  personId,
  name,
  isStudent,
  openAlerts,
  request,
}: {
  personId: string;
  name: string;
  isStudent: boolean;
  openAlerts: number; // safety alerts nobody has followed up
  request: { by: string; on: string } | null;
}) {
  const [state, formAction, pending] = useActionState(deletePerson, initialState);
  return (
    <div className="mt-1 text-sm">
      {request && (
        <form action={closeDeletionRequest} className="my-2 rounded-lg bg-amber-50 p-3">
          <input type="hidden" name="student_id" value={personId} />
          <p>
            <strong>
              {request.by} asked on {request.on} for this account to be deleted.
            </strong>{" "}
            Check with them first, then delete it below.
          </p>
          <button className="mt-2 rounded-lg border border-zinc-300 bg-white px-3 py-1.5 font-medium">
            They changed their mind: keep it
          </button>
        </form>
      )}
      <details>
        <summary className="cursor-pointer text-zinc-600 underline">Delete this account</summary>
        <form action={formAction} className="mt-2 flex flex-col gap-3 rounded-lg border border-red-200 p-3">
          <input type="hidden" name="person_id" value={personId} />
          <p>
            {isStudent
              ? "This deletes their log-in, progress, answers, explanations, notes photos, flags and feedback."
              : "This deletes their log-in, links and feedback. Their children's accounts stay."}{" "}
            It can&apos;t be undone.
          </p>
          {openAlerts > 0 && (
            <p className="font-medium text-red-800">
              {openAlerts === 1 ? "There is a safety alert" : `There are ${openAlerts} safety alerts`} about this student that nobody
              has followed up. Do that first: deleting the account deletes the alert too.
            </p>
          )}
          <label className="flex flex-col gap-1">
            <span>
              Type <strong>{name}</strong> to confirm
            </span>
            <input name="confirm_name" autoComplete="off" required className="rounded-lg border border-zinc-300 px-3 py-2 text-base" />
          </label>
          <button disabled={pending} className="self-start rounded-lg bg-red-700 px-4 py-2 font-medium text-white disabled:opacity-50">
            {pending ? "Deleting…" : "Delete for good"}
          </button>
          {state.message && (
            <p role="alert" className="text-red-700">
              {state.message}
            </p>
          )}
        </form>
      </details>
    </div>
  );
}
