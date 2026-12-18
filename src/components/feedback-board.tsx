"use client";

import { useState } from "react";
import { updateFeedback } from "@/app/mentor/feedback/actions";
import type { FeedbackItem } from "@/components/feedback-list";
import { COLUMN_LABEL, REPLY_MAX_CHARS, STATUSES, type FeedbackStatus, type Spot } from "@/lib/feedback";

export type BoardItem = FeedbackItem & { sender: string; date: string; topic: string | null; device: string | null };

const COLUMNS: FeedbackStatus[] = ["new", "planned", "doing", "done"];

// The admin's board. Move a card with its menu, or drag it with a mouse.
export function FeedbackBoard({ items: start }: { items: BoardItem[] }) {
  const [items, setItems] = useState(start);
  const [over, setOver] = useState<FeedbackStatus | null>(null);
  const [problem, setProblem] = useState("");

  async function save(id: string, change: { status?: FeedbackStatus; reply?: string }): Promise<boolean> {
    const before = items.find((i) => i.id === id);
    if (!before) return false;
    const after = { ...before, ...change };
    const put = (item: BoardItem) => setItems((all) => all.map((i) => (i.id === id ? item : i)));
    put(after); // straight away; put back if saving fails
    setProblem("");
    const saved = await updateFeedback(id, after.status, after.reply ?? "").catch(() => false);
    if (!saved) {
      put(before);
      setProblem("That didn't save. Please try again.");
    }
    return saved;
  }

  const column = (status: FeedbackStatus) => {
    const cards = items.filter((i) => i.status === status);
    return (
      <section
        key={status}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(status);
        }}
        onDragLeave={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(null);
        }}
        onDrop={(e) => {
          e.preventDefault();
          setOver(null);
          const id = e.dataTransfer.getData("text/plain");
          if (items.some((i) => i.id === id && i.status !== status)) void save(id, { status });
        }}
        className={`min-w-0 rounded-xl p-3 ${over === status ? "bg-blue-50 ring-2 ring-blue-300" : "bg-zinc-50"}`}
      >
        <h2 className="mb-3 font-semibold">
          {COLUMN_LABEL[status]} <span className="font-normal text-zinc-600">{cards.length}</span>
        </h2>
        <ul className="flex flex-col gap-3">
          {cards.map((item) => (
            <Card key={item.id} item={item} save={save} />
          ))}
        </ul>
        {cards.length === 0 && <p className="text-sm text-zinc-600">Nothing here.</p>}
      </section>
    );
  };

  return (
    <>
      {problem && (
        <p role="alert" className="mb-3 text-sm text-red-700">
          {problem}
        </p>
      )}
      <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-4">{COLUMNS.map(column)}</div>
      <div className="mt-4">{column("not_now")}</div>
    </>
  );
}

function Card({
  item,
  save,
}: {
  item: BoardItem;
  save: (id: string, change: { status?: FeedbackStatus; reply?: string }) => Promise<boolean>;
}) {
  const [reply, setReply] = useState(item.reply ?? "");
  const changed = reply.trim() !== (item.reply ?? "");
  return (
    <li
      draggable
      onDragStart={(e) => e.dataTransfer.setData("text/plain", item.id)}
      className="rounded-lg border border-zinc-200 bg-white p-3 shadow-sm"
    >
      <p className="break-words whitespace-pre-wrap">{item.body}</p>
      <div className="mt-3 flex gap-3 text-sm text-zinc-600">
        {item.spot && <Screen spot={item.spot} />}
        <div className="min-w-0 break-words">
          {item.spot && <p className="font-medium text-zinc-900">{item.spot.label}</p>}
          <p>
            {item.area}
            {item.topic && `: ${item.topic}`}
          </p>
          {item.device && (
            <p>
              {item.device}
              {item.spot && `, ${item.spot.width} × ${item.spot.height}`}
            </p>
          )}
          <p>
            {item.sender} · {item.date}
          </p>
        </div>
      </div>
      <label className="mt-3 flex items-center gap-2 text-sm">
        Move to
        <select
          value={item.status}
          onChange={(e) => void save(item.id, { status: e.target.value as FeedbackStatus })}
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 text-base sm:text-sm"
        >
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {COLUMN_LABEL[s]}
            </option>
          ))}
        </select>
      </label>
      <details className="mt-2 text-sm" open={item.reply !== null}>
        <summary className="cursor-pointer text-zinc-600">Reply</summary>
        <textarea
          aria-label="Your reply"
          value={reply}
          onChange={(e) => setReply(e.target.value)}
          rows={2}
          maxLength={REPLY_MAX_CHARS}
          className="mt-2 w-full rounded-lg border border-zinc-300 px-2 py-1.5 text-base sm:text-sm"
        />
        {changed && (
          <button
            type="button"
            onClick={() => void save(item.id, { reply: reply.trim() })}
            className="mt-1 rounded-lg bg-zinc-900 px-3 py-1.5 font-medium text-white"
          >
            Save reply
          </button>
        )}
      </details>
    </li>
  );
}

// The shape of the sender's screen, with a dot where they tapped.
function Screen({ spot }: { spot: Spot }) {
  const scale = 56 / Math.max(spot.width, spot.height);
  return (
    <div
      aria-hidden
      className="relative shrink-0 rounded border-2 border-zinc-300"
      style={{ width: Math.max(20, spot.width * scale), height: Math.max(20, spot.height * scale) }}
    >
      <span
        className="absolute h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-blue-600"
        style={{ left: `${spot.x * 100}%`, top: `${spot.y * 100}%` }}
      />
    </div>
  );
}
