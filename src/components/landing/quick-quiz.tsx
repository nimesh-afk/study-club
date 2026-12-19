"use client";

import { useEffect, useRef, useState } from "react";
import { Science } from "@/components/science";
import { SubjectSymbol } from "@/components/subject-look";
import { WAITLIST_SUBJECTS } from "@/lib/marketing/config";
import { TRY_QUESTIONS } from "@/lib/marketing/try-questions";

const focus = "outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]";
type Run = { code: string; queue: number[]; at: number; picked: number | null; missed: number[] };

// Pick a subject, answer three questions. Anything missed comes back at the end,
// the way the app does it. Nothing is saved or sent.
export function QuickQuiz({ display }: { display: string }) {
  const [run, setRun] = useState<Run | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const started = useRef(false);
  const step = run && `${run.code} ${run.at}`;
  // Move the keyboard and screen reader to the new question, but not on first load.
  useEffect(() => {
    if (started.current) heading.current?.focus();
    started.current = true;
  }, [step]);

  const title = `${display} text-2xl leading-8 font-semibold scroll-mt-20 text-balance focus:outline-none sm:text-[1.75rem]`;
  const button = `inline-flex min-h-12 items-center bg-[#1d3c9e] px-6 font-semibold text-white hover:bg-[#162f7d] ${focus}`;

  if (!run)
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className={title}>
          Pick a subject
        </h2>
        <ul className="mt-4 flex flex-col gap-2">
          {WAITLIST_SUBJECTS.map((s) => (
            <li key={s.code}>
              <button
                type="button"
                onClick={() => setRun({ code: s.code, queue: [0, 1, 2], at: 0, picked: null, missed: [] })}
                className={`flex min-h-13 w-full items-center gap-3 border border-[#b9cbe6] bg-white px-4 text-left text-lg font-medium hover:border-[#1d3c9e] hover:bg-[#f4f8fd] ${focus}`}
              >
                <SubjectSymbol code={s.code} />
                {s.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
    );

  const { code, queue, at, picked, missed } = run;
  if (at >= queue.length) {
    const firstGo = 3 - missed.length;
    return (
      <div>
        <h2 ref={heading} tabIndex={-1} className={title}>
          {firstGo === 3 ? "Three from three" : `${firstGo} from 3 first go, and all 3 by the end`}
        </h2>
        <p className="mt-4">
          {firstGo === 3
            ? "In Study Club those would come back another day, then later and later, to check you still know them."
            : "What you missed came back until you got it. In Study Club it's back in ten minutes, then another day, then later and later."}
        </p>
        <button type="button" onClick={() => setRun(null)} className={`${button} mt-6`}>
          Try another subject
        </button>
      </div>
    );
  }

  const index = queue[at];
  const { q, options, right, why } = TRY_QUESTIONS[code][index];
  const back = at >= 3;
  const pick = (i: number) =>
    setRun({
      ...run,
      picked: i,
      queue: i === right ? queue : [...queue, index],
      missed: i === right || missed.includes(index) ? missed : [...missed, index],
    });

  return (
    <div>
      <p className="text-base">
        {back ? <mark className="bg-[#ffec80] px-1 font-semibold text-inherit">This one&apos;s back</mark> : `Question ${at + 1} of 3`}
      </p>
      <h2 ref={heading} tabIndex={-1} className={`${title} mt-2`}>
        <Science text={q} />
      </h2>
      <ul className="mt-5 flex flex-col gap-2">
        {options.map((option, i) => {
          const show = picked !== null && (i === right || i === picked);
          const colour = !show
            ? "border-[#b9cbe6] bg-white enabled:hover:border-[#1d3c9e] enabled:hover:bg-[#f4f8fd]"
            : i === right
              ? "border-[#1f7a4d] bg-[#e9f6ef]"
              : "border-[#d9434f] bg-[#fdeff0]";
          return (
            <li key={option}>
              <button
                type="button"
                disabled={picked !== null}
                onClick={() => pick(i)}
                className={`flex min-h-12 w-full items-center gap-3 border px-4 py-2.5 text-left leading-snug ${focus} ${colour} ${picked !== null && !show ? "text-[#5a6780]" : ""}`}
              >
                <span className="font-semibold text-[#1d3c9e]">{"ABCD"[i]}</span>
                <span>
                  <Science text={option} />
                </span>
                {show && <span className="ml-auto shrink-0 text-sm font-semibold">{i === right ? "Right answer" : "Not quite"}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div role="status">
        {picked !== null && (
          <p className="mt-4">
            <strong>{picked === right ? "Yes." : `It's ${"ABCD"[right]}.`}</strong> <Science text={why} />
            {picked !== right && " You'll see this one again."}
          </p>
        )}
      </div>
      {picked !== null && (
        <button type="button" onClick={() => setRun({ ...run, at: at + 1, picked: null })} className={`${button} mt-4`}>
          {at + 1 < queue.length ? "Next question" : "See how you went"}
        </button>
      )}
    </div>
  );
}
