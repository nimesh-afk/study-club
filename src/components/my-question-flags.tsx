// The questions a student flagged, with what the mentor decided.
import { Science } from "@/components/science";
import { showDate } from "@/lib/dates";
import { FLAG_STATUS_LABEL, REASONS, type FlagReason, type FlagStatus } from "@/lib/flags/rules";

export type MyFlag = {
  id: string;
  reason: FlagReason;
  note: string | null;
  status: FlagStatus;
  reply: string | null;
  created_at: string;
  stem: string;
  topic: string;
};

const STYLE: Record<FlagStatus, string> = {
  open: "bg-zinc-100 text-zinc-700",
  fixed: "bg-green-100 text-green-900",
  no_change: "bg-zinc-100 text-zinc-700",
};

export function MyQuestionFlags({ flags }: { flags: MyFlag[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {flags.map((f) => (
        <li key={f.id} className="rounded-xl border border-zinc-200 p-4">
          <p className="flex flex-wrap items-center gap-2 text-sm text-zinc-600">
            <span className={`rounded px-2 py-0.5 text-xs font-medium ${STYLE[f.status]}`}>{FLAG_STATUS_LABEL[f.status]}</span>
            {f.topic && `${f.topic} · `}
            {showDate(f.created_at)}
          </p>
          <p className="mt-2 line-clamp-3 whitespace-pre-line">
            <Science text={f.stem} />
          </p>
          <p className="mt-2 text-sm break-words text-zinc-600">
            You said: {REASONS[f.reason]}
            {f.note && `. ${f.note}`}
          </p>
          {f.reply && (
            <div className="mt-3 rounded-lg bg-zinc-50 p-3">
              <p className="text-sm font-medium">Reply</p>
              <p className="mt-1 break-words whitespace-pre-wrap">{f.reply}</p>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
