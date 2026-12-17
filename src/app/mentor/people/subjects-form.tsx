"use client";

import { useActionState } from "react";
import { SubjectCheckboxes, type SubjectOption } from "@/components/subject-checkboxes";
import { updateSubjects, type InviteState } from "./actions";

const initialState: InviteState = { message: "", isError: false };

// Changes which subjects a student is enrolled in.
export function SubjectsForm({
  studentId,
  subjects,
  enrolled,
}: {
  studentId: string;
  subjects: SubjectOption[];
  enrolled: string[];
}) {
  const [state, formAction, pending] = useActionState(updateSubjects, initialState);
  return (
    <details className="mt-1 text-sm">
      <summary className="cursor-pointer text-zinc-600 underline">Change subjects</summary>
      {/* key: show the saved ticks again after saving. */}
      <form key={enrolled.join()} action={formAction} className="mt-2 flex flex-col gap-3 rounded-lg border border-zinc-200 p-3">
        <input type="hidden" name="student_id" value={studentId} />
        <SubjectCheckboxes subjects={subjects} enrolled={enrolled} />
        <p className="text-zinc-600">Taking a subject away hides it. Their progress is kept if you add it back.</p>
        <button disabled={pending} className="self-start rounded-lg border border-zinc-300 px-3 py-1.5 font-medium disabled:opacity-50">
          {pending ? "Saving…" : "Save subjects"}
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
