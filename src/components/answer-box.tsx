"use client";

import { useEffect, useRef, useState } from "react";
import { Science } from "@/components/science";
import { formatScience } from "@/lib/science/format";
import { readTyped, replaceArrows, symbolHelp } from "@/lib/science/typing";

// The box for a written answer. In chemistry and maths it has keys for symbols that are
// hard to find on a phone, and shows how the answer looks with small numbers and charges.
// The answer itself stays plain text.
export function AnswerBox({
  label,
  subjectCode,
  name,
  rows,
  readOnly = false,
}: {
  label: string;
  subjectCode: string;
  name?: string;
  rows: number;
  readOnly?: boolean;
}) {
  const box = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState("");
  const help = symbolHelp(subjectCode);

  // A plain listener (not onChange) so it also hears answers put back after a page reload.
  useEffect(() => {
    const field = box.current;
    if (!field) return;
    function onInput(e: Event) {
      const { value, selectionEnd } = field!;
      // Only for new typing, and not halfway through a word on keyboards that build words up.
      if (help && !(e as InputEvent).isComposing) {
        const fixed = replaceArrows(value);
        if (fixed !== value) {
          // Keep the cursor where it was, counted from the end.
          const fromEnd = value.length - selectionEnd;
          field!.value = fixed;
          field!.setSelectionRange(fixed.length - fromEnd, fixed.length - fromEnd);
        }
      }
      setText(field!.value);
    }
    field.addEventListener("input", onInput);
    return () => field.removeEventListener("input", onInput);
  }, [help]);

  function insert(symbol: string) {
    const field = box.current;
    if (!field) return;
    const { selectionStart: start, selectionEnd: end, value } = field;
    if (value.length - (end - start) + symbol.length > field.maxLength) return;
    // No double spaces around an arrow or plus.
    const before = value[start - 1];
    const add = symbol.startsWith(" ") && (start === 0 || before === " " || before === "\n") ? symbol.slice(1) : symbol;
    field.setRangeText(add, start, end, "end");
    // Tells the form (saving the draft) and the preview, the same as typing does.
    field.dispatchEvent(new Event("input", { bubbles: true }));
    field.focus();
  }

  const seen = readTyped(text);
  const showPreview = help !== null && formatScience(seen).some((node) => typeof node !== "string");

  return (
    <div className="flex flex-col gap-2 text-sm">
      <label className="flex flex-col gap-1">
        {label}
        <textarea
          ref={box}
          name={name}
          rows={rows}
          maxLength={3000}
          readOnly={readOnly}
          // Phones "correct" formulas into words.
          autoCapitalize={help ? "off" : undefined}
          autoCorrect={help ? "off" : undefined}
          spellCheck={help ? false : undefined}
          className="w-full rounded-lg border border-zinc-300 px-3 py-2.5 text-base outline-none focus:border-zinc-900"
        />
      </label>
      {help && !readOnly && (
        <>
          {/* One row that slides sideways on a phone, so the answer stays on screen above the keyboard. */}
          <div role="group" aria-label="Symbols" className="-mx-4 flex gap-1.5 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {help.keys.map((key) => (
              <button
                key={key.label}
                type="button"
                aria-label={key.name}
                // Keeps the cursor in the box, so a phone's keyboard stays open.
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => insert(key.insert)}
                className="min-h-11 min-w-11 shrink-0 rounded-lg border border-zinc-300 bg-white px-2.5 text-base hover:bg-zinc-50"
              >
                {key.label}
              </button>
            ))}
          </div>
          <p className="text-zinc-600">{help.tip}</p>
        </>
      )}
      {showPreview && (
        <div className="rounded-lg bg-zinc-50 px-3 py-2">
          <p className="text-zinc-600">How it looks</p>
          <p className="mt-0.5 text-lg break-words whitespace-pre-wrap">
            <Science text={seen} />
          </p>
        </div>
      )}
    </div>
  );
}
