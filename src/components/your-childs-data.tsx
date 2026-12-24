"use client";

import { useActionState } from "react";
import { setDeletionRequest } from "@/app/parent/actions";

// On the parent page: download a child's information, or ask for the account to be deleted.
export function YourChildsData({ studentId, name, requestedOn }: { studentId: string; name: string; requestedOn: string | null }) {
  const [message, action, busy] = useActionState(setDeletionRequest, "");
  return (
    <section className="mt-8 rounded-xl border border-zinc-200 p-4">
      <h2 className="font-semibold">{name}&apos;s information</h2>
      <p className="mt-1 text-sm text-zinc-600">
        Download a copy of {name}&apos;s account details and progress. It opens in any web browser.
      </p>
      <a
        href={`/parent/download?student=${studentId}`}
        download
        className="mt-3 inline-flex min-h-11 items-center rounded-lg border border-zinc-300 px-4 font-medium"
      >
        Download
      </a>

      {requestedOn ? (
        <form action={action} className="mt-4 rounded-lg bg-amber-50 p-3 text-sm">
          <input type="hidden" name="student_id" value={studentId} />
          <p>
            <strong>A parent asked on {requestedOn} for this account to be deleted.</strong> Nothing has been deleted yet. The club
            admin will do it, and {name} can use the app until then.
          </p>
          <button disabled={busy} className="mt-2 rounded-lg border border-zinc-300 bg-white px-4 py-2.5 font-medium disabled:opacity-50">
            {busy ? "Saving…" : "Keep the account"}
          </button>
        </form>
      ) : (
        <details className="mt-2 text-sm">
          <summary className="cursor-pointer py-2 text-zinc-600 underline">Ask to delete {name}&apos;s account</summary>
          <form action={action} className="rounded-lg border border-zinc-200 p-3">
            <input type="hidden" name="student_id" value={studentId} />
            <input type="hidden" name="ask" value="yes" />
            <p>
              This asks the club admin to delete {name}&apos;s account and everything in it: progress, answers, explanations and
              notes. Once it&apos;s done it can&apos;t be brought back, so download a copy first if you want one.
            </p>
            <button disabled={busy} className="mt-3 rounded-lg border border-red-300 px-4 py-2.5 font-medium text-red-800 disabled:opacity-50">
              {busy ? "Sending…" : "Ask to delete the account"}
            </button>
          </form>
        </details>
      )}
      {message && (
        <p role="alert" className="mt-2 text-sm text-red-700">
          {message}
        </p>
      )}
    </section>
  );
}
