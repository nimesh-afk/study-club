"use client";

import { useActionState, useState } from "react";
import { chooseSubjects, openPortal, setEnding, startPaying } from "@/lib/billing/actions";

const primary = "min-h-12 w-full rounded-lg sm:w-auto bg-zinc-900 px-4 py-2.5 font-medium text-white disabled:opacity-50";
const plain = "min-h-12 w-full rounded-lg sm:w-auto border border-zinc-300 px-4 py-2.5 font-medium disabled:opacity-50";

function Message({ text }: { text: string }) {
  if (!text) return null;
  return (
    <p role="status" className={`mt-2 text-sm ${text === "Saved." ? "text-green-800" : "text-red-700"}`}>
      {text}
    </p>
  );
}

export function PayButton({ studentId }: { studentId: string }) {
  const [message, action, busy] = useActionState(startPaying, "");
  return (
    <form action={action}>
      <input type="hidden" name="student_id" value={studentId} />
      <button disabled={busy} className={primary}>
        {busy ? "One moment…" : "Go to payment"}
      </button>
      <Message text={message} />
    </form>
  );
}

export function PortalButton({ studentId }: { studentId: string }) {
  const [message, action, busy] = useActionState(openPortal, "");
  return (
    <form action={action}>
      <input type="hidden" name="student_id" value={studentId} />
      <button disabled={busy} className={plain}>
        {busy ? "One moment…" : "Change card, get receipts or cancel"}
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
        {busy ? "One moment…" : ending ? "Keep Premium" : "Cancel Premium"}
      </button>
      {!ending && (
        <p className="mt-2 text-sm text-zinc-600">
          Nothing more is charged, and Premium stays on{until ? ` until ${until}` : " until the end of the month"}. After that the
          account moves to Free, with one subject. All progress is kept.
        </p>
      )}
      <Message text={message} />
    </form>
  );
}

type Subject = { id: string; name: string };

type Save = (previous: string, formData: FormData) => Promise<string>;

export function SubjectsForm({ studentId, subjects, current, save = chooseSubjects }: { studentId: string; subjects: Subject[]; current: string[]; save?: Save }) {
  const [message, action, busy] = useActionState(save, "");
  const [ticked, setTicked] = useState(current.filter((id) => subjects.some((s) => s.id === id)));
  return (
    <form action={action}>
      <input type="hidden" name="student_id" value={studentId} />
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 font-medium">Subjects (all included)</legend>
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
          </label>
        ))}
      </fieldset>
      <p className="mt-2 text-sm text-zinc-600">Taking a subject away hides it. Its progress is kept and comes back if you add it again.</p>
      <button disabled={busy || ticked.length === 0} className={`mt-3 ${primary}`}>
        {busy ? "One moment…" : "Save subjects"}
      </button>
      <Message text={message} />
    </form>
  );
}
