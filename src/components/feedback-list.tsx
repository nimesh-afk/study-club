// A person's own suggestions, with how far each one has got and any reply.
import { showDate } from "@/lib/dates";
import { STATUS_LABEL, STATUS_STYLE, type FeedbackStatus, type Spot } from "@/lib/feedback";

export type FeedbackItem = {
  id: string;
  area: string;
  body: string;
  status: FeedbackStatus;
  reply: string | null;
  spot: Spot | null;
  created_at: string;
};

export function FeedbackList({ items }: { items: FeedbackItem[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-zinc-200 p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="min-w-0 text-sm break-words text-zinc-600">
              {item.area}
              {item.spot && ` · ${item.spot.label}`} · {showDate(item.created_at)}
            </p>
            <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[item.status]}`}>
              {STATUS_LABEL[item.status]}
            </span>
          </div>
          <p className="mt-2 break-words whitespace-pre-wrap">{item.body}</p>
          {item.reply && (
            <div className="mt-3 rounded-lg bg-zinc-50 p-3">
              <p className="text-sm font-medium">Reply</p>
              <p className="mt-1 break-words whitespace-pre-wrap">{item.reply}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
