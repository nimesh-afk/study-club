"use client";

import { useActionState } from "react";
import { updateExamQuestions, type InviteState } from "./actions";

const initialState: InviteState = { message: "", isError: false };

// Whether this student may be shown VCAA past exam questions (roadmap job 13).
export function ExamQuestionsForm({ studentId, allowed }: { studentId: string; allowed: boolean }) {
  const [state, formAction, pending] = useActionState(updateExamQuestions, initialState);
  return (
    <details className="mt-1 text-sm">
      <summary className="cursor-pointer text-zinc-600 underline">
        {allowed ? "Gets VCAA past exam questions" : "Original questions only"}
      </summary>
      {/* key: show the saved tick again after saving. */}
      <form key={String(allowed)} action={formAction} className="mt-2 flex flex-col gap-3 rounded-lg border border-zinc-200 p-3">
        <input type="hidden" name="student_id" value={studentId} />
        <label className="flex items-start gap-2">
          <input type="checkbox" name="exam_questions" value="yes" defaultChecked={allowed} className="mt-1" />
          <span>Show this student VCAA past exam questions</span>
        </label>
        <p className="text-zinc-600">
          Leave this off for anyone who pays, until VCAA has given permission in writing. Turning it off hides those
          questions from new quizzes and the daily review, and drops any quiz they haven&apos;t sent yet. Results of finished
          quizzes stay as they were.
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
