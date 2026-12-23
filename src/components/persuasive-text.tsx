import Link from "next/link";
import type { PersuasiveText } from "@/lib/english/texts";

// A persuasive text as students read it: background box first, as in the exam.
export function PersuasiveTextView({ text }: { text: PersuasiveText }) {
  return (
    <>
      <Link href="/student/english" className="text-sm text-zinc-600">
        ← Argument analysis
      </Link>
      <h1 className="mt-2 text-2xl font-semibold">{text.title}</h1>
      <p className="mt-3 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm">
        <strong>Background.</strong> {text.background}
      </p>
      <article className="mt-4 flex flex-col gap-3 leading-relaxed">
        <p className="text-sm font-medium text-zinc-600">{text.form}</p>
        {text.body.split(/\n\s*\n/).map((para, i) => (
          <p key={i}>{para}</p>
        ))}
        {text.visuals?.map((v) => (
          <figure key={v.label} className="rounded-xl border border-dashed border-zinc-300 p-4 text-sm">
            <figcaption className="font-medium">{v.label} (described in words)</figcaption>
            <p className="mt-1">{v.describe}</p>
          </figure>
        ))}
      </article>
      <p className="mt-4 text-xs text-zinc-500">Written by Study Club for practice. The people and places in it are made up.</p>
    </>
  );
}
