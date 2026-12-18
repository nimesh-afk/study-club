import { AnswerForm } from "@/app/mentor/feedback/answer-form";
import { FeedbackBadge, type FeedbackItem } from "@/components/feedback-list";
import { showDate } from "@/lib/dates";

export type InboxItem = FeedbackItem & { user_id: string };

// Waiting suggestions first, then planned ones, then the rest. Newest first in each group.
const GROUPS = [
  { title: "Waiting for an answer", has: ["new"] },
  { title: "Planned", has: ["planned"] },
  { title: "Finished", has: ["done", "not_now"] },
];

export function FeedbackInbox({
  items,
  people,
}: {
  items: InboxItem[];
  people: { id: string; display_name: string; role: string }[];
}) {
  if (items.length === 0) return <p className="text-zinc-600">No suggestions yet.</p>;
  const personOf = new Map(people.map((p) => [p.id, p]));
  return GROUPS.map(({ title, has }) => {
    const group = items.filter((i) => has.includes(i.status));
    if (group.length === 0) return null;
    return (
      <section key={title} className="mb-8">
        <h2 className="mb-3 text-lg font-semibold">
          {title} ({group.length})
        </h2>
        <ul className="flex flex-col gap-3">
          {group.map((item) => {
            const person = personOf.get(item.user_id);
            return (
              <li key={item.id} className="rounded-xl border border-zinc-200 p-4">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm text-zinc-600">
                    <strong className="text-zinc-900">{person?.display_name ?? "Someone"}</strong> ({person?.role ?? "unknown"}) ·{" "}
                    {item.area} · {showDate(item.created_at)}
                  </p>
                  <FeedbackBadge status={item.status} />
                </div>
                <p className="mt-2 break-words whitespace-pre-wrap">{item.body}</p>
                <AnswerForm id={item.id} status={item.status} reply={item.reply} />
              </li>
            );
          })}
        </ul>
      </section>
    );
  });
}
