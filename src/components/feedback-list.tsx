// A person's own suggestions with the answers they got.
import { showDate } from "@/lib/dates";
import { STATUS_LABEL, STATUS_STYLE, type FeedbackStatus } from "@/lib/feedback";

export type FeedbackItem = {
  id: string;
  area: string;
  body: string;
  status: FeedbackStatus;
  reply: string | null;
  created_at: string;
};

export function FeedbackBadge({ status }: { status: FeedbackStatus }) {
  return <span className={`shrink-0 rounded px-2 py-0.5 text-xs font-medium ${STATUS_STYLE[status]}`}>{STATUS_LABEL[status]}</span>;
}

export function FeedbackList({ items }: { items: FeedbackItem[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id} className="rounded-xl border border-zinc-200 p-4">
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm text-zinc-600">
              {item.area} · {showDate(item.created_at)}
            </p>
            <FeedbackBadge status={item.status} />
          </div>
          <p className="mt-2 break-words whitespace-pre-wrap">{item.body}</p>
          {item.reply && (
            <div className="mt-3 rounded-lg bg-zinc-50 p-3">
              <p className="text-sm font-medium">Answer</p>
              <p className="mt-1 break-words whitespace-pre-wrap">{item.reply}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
