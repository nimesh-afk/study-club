"use client";

import { useActionState, useState } from "react";
import { monthlyPrice } from "@/lib/billing/rules";
import { changeSubjects, openBilling, setEnding, startPaying } from "./actions";

type Subject = { id: string; name: string };
const primary = "rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white disabled:opacity-50";
const plain = "rounded-lg border border-zinc-300 px-4 py-2.5 font-medium disabled:opacity-50";

function Message({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p role="status" className={`mt-2 text-sm ${text === "Saved." ? "text-green-800" : "text-red-700"}`}>
      {text}
    </p>
  );
}

// Choosing subjects, with the price as you tick. `current` is what they pay for now (empty: not paying yet).
export function SubjectsForm({ studentId, subjects, current }: { studentId: string; subjects: Subject[]; current: string[] }) {
  const paying = current.length > 0;
  const [message, action, busy] = useActionState(paying ? changeSubjects : startPaying, "");
  const [ticked, setTicked] = useState(current);
  const same = paying && ticked.length === current.length && ticked.every((id) => current.includes(id));
  return (
    <form action={action}>
      <input type="hidden" name="student_id" value={studentId} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Subjects</legend>
        {subjects.map((s) => (
          <label key={s.id} className="flex items-center gap-3 rounded-lg border border-zinc-200 p-3">
            <input
              type="checkbox"
              name="subject_ids"
              value={s.id}
              checked={ticked.includes(s.id)}
              onChange={(e) => setTicked(e.target.checked ? [...ticked, s.id] : ticked.filter((id) => id !== s.id))}
            />
            <span className="flex-1">{s.name}</span>
            <span className="text-sm text-zinc-600">{monthlyPrice(1)} a month</span>
          </label>
        ))}
      </fieldset>
      <p className="mt-3 text-lg">
        <strong>{monthlyPrice(ticked.length)}</strong> a month
      </p>
      <p className="mt-1 text-sm text-zinc-600">
        {paying
          ? "If you add or take away a subject part-way through a month, your next bill is adjusted for the days left."
          : "It renews each month until you cancel. You can cancel here any time, and keep access until the end of the month you've paid for."}
      </p>
      <button disabled={busy || ticked.length === 0 || same} className={`mt-3 ${primary}`}>
        {busy ? "One moment…" : paying ? "Change subjects" : "Go to payment"}
      </button>
      <Message text={message} />
    </form>
  );
}

export function CancelForm({ studentId, ending, until }: { studentId: string; ending: boolean; until: string | null }) {
  const [message, action, busy] = useActionState(setEnding, "");
  return (
    <form action={action}>
      <input type="hidden" name="student_id" value={studentId} />
      <input type="hidden" name="ending" value={ending ? "no" : "yes"} />
      <button disabled={busy} className={plain}>
        {busy ? "One moment…" : ending ? "Keep my subscription" : "Cancel my subscription"}
      </button>
      {!ending && (
        <p className="mt-2 text-sm text-zinc-600">
          Nothing more is charged, and Premium stays on{until ? ` until ${until}` : " until the end of the month"}. After that the
          account moves to Free. Progress is kept.
        </p>
      )}
      <Message text={message} />
    </form>
  );
}

export function BillingButton({ studentId }: { studentId: string }) {
  const [message, action, busy] = useActionState(openBilling, "");
  return (
    <form action={action}>
      <input type="hidden" name="student_id" value={studentId} />
      <button disabled={busy} className={plain}>
        {busy ? "One moment…" : "Change card or get receipts"}
      </button>
      <Message text={message} />
    </form>
  );
}
