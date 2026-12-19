"use client";

import { useState } from "react";

// A question to try, marked the way the app does it. Written for this page.
const OPTIONS = [
  { text: "Read the list ten times tonight", right: false },
  { text: "Highlight the hardest words, then read them again before bed", right: false },
  { text: "Test herself tomorrow, again in a few days, and again next week", right: true },
  { text: "Study the list for an extra hour tonight", right: false },
];

export function TryOne() {
  const [picked, setPicked] = useState<number | null>(null);
  const right = picked !== null && OPTIONS[picked].right;
  return (
    <div>
      <p className="max-w-xl text-lg font-medium">
        Maya learns 20 French words on Sunday night. What will help her most to remember them in a month?
      </p>
      <ul className="mt-4 flex max-w-xl flex-col gap-2">
        {OPTIONS.map((option, i) => {
          const show = picked !== null && (option.right || picked === i);
          return (
            <li key={option.text}>
              <button
                type="button"
                disabled={picked !== null}
                onClick={() => setPicked(i)}
                className={`flex min-h-12 w-full items-center gap-3 border px-4 py-2.5 text-left outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e] ${
                  show
                    ? option.right
                      ? "border-[#1f7a4d] bg-[#e9f6ef]"
                      : "border-[#d9434f] bg-[#fdeff0]"
                    : "border-[#b9cbe6] enabled:hover:border-[#1d3c9e] enabled:hover:bg-[#f4f8fd]"
                } ${picked !== null && !show ? "text-[#5a6780]" : ""}`}
              >
                <span className="font-semibold text-[#1d3c9e]">{"ABCD"[i]}</span>
                <span>{option.text}</span>
                {show && <span className="ml-auto shrink-0 text-sm font-semibold">{option.right ? "Right answer" : "Not quite"}</span>}
              </button>
            </li>
          );
        })}
      </ul>
      <div role="status" className="mt-4 max-w-xl">
        {picked !== null && (
          <>
            <p>
              <strong>{right ? "That's it." : "It's C."}</strong> Pulling something out of memory, with gaps in between, makes it last
              longer than reading it again.
            </p>
            <p className="mt-2">
              {right
                ? "In Study Club, a question you get right comes back another day, and the gaps grow as you remember it."
                : "In Study Club, a question you miss comes back in ten minutes, then keeps coming back until you know it."}
            </p>
            <button
              type="button"
              onClick={() => setPicked(null)}
              className="mt-2 min-h-11 text-[#1d3c9e] underline underline-offset-4 outline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1d3c9e]"
            >
              Try again
            </button>
          </>
        )}
      </div>
    </div>
  );
}
