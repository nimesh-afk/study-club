"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { createPortal } from "react-dom";
import { sendFeedback } from "@/app/feedback/actions";
import { FEEDBACK_MAX_CHARS, type Spot } from "@/lib/feedback";
import { spotLabel } from "@/lib/feedback-spot";

type Pin = { spot: Spot; left: number; top: number }; // left/top: where on the whole page
type Outline = { left: number; top: number; width: number; height: number };

// The Feedback button on every signed-in page: tap it, tap what you mean, write a note.
// On a phone it never covers the page: it's the last tab at the bottom, or (place="header",
// on pages with one job, such as a quiz) a button at the top. On a bigger screen it floats in the corner.
// It records the name of what was tapped and where, never a picture of the screen.
export function FeedbackButton({
  isStudent,
  listHref,
  place = "tab",
}: {
  isStudent: boolean;
  listHref: string;
  place?: "tab" | "header";
}) {
  const path = usePathname();
  const router = useRouter();
  const [mode, setMode] = useState<"off" | "picking" | "writing" | "sent">("off");
  const [pin, setPin] = useState<Pin | null>(null); // null: the whole page
  const [outline, setOutline] = useState<Outline | null>(null);
  const [text, setText] = useState(""); // kept if they close it halfway
  const [message, setMessage] = useState("");
  const [busy, startTransition] = useTransition();
  const cover = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);

  function close() {
    setMode("off");
    setPin(null);
    setOutline(null);
    setMessage("");
  }

  useEffect(() => {
    if (mode === "off") return;
    if (mode === "writing") box.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [mode]);

  // What's on the page at this point, looking through our own cover.
  function under(x: number, y: number): Element | null {
    const sheet = cover.current;
    if (!sheet) return null;
    sheet.style.pointerEvents = "none";
    const el = document.elementFromPoint(x, y);
    sheet.style.pointerEvents = "";
    return el;
  }

  function write(next: Pin | null) {
    setPin(next);
    setOutline(null);
    setMode("writing");
  }

  function send() {
    startTransition(async () => {
      // A lost connection must not break the page underneath (it could be a quiz).
      const result = await sendFeedback({
        body: text,
        page: path,
        spot: pin?.spot ?? null,
        touch: navigator.maxTouchPoints > 1,
      }).catch(() => ({ ok: false as const, message: "It didn't send. Check your connection and try again." }));
      if (!result.ok) return setMessage(result.message);
      setText("");
      setPin(null);
      setMessage("");
      setMode("sent");
      if (path === "/feedback" || path === "/mentor/feedback") router.refresh();
    });
  }

  const button = (
    <button
      type="button"
      onClick={() => setMode("picking")}
      className={`flex items-center justify-center font-medium sm:fixed sm:right-4 sm:bottom-4 sm:z-40 sm:min-h-0 sm:flex-none sm:flex-row sm:gap-1.5 sm:rounded-full sm:border sm:border-zinc-300 sm:bg-white sm:px-4 sm:py-2.5 sm:text-sm sm:text-zinc-900 sm:shadow-md sm:hover:bg-zinc-50 ${
        place === "tab" ? "min-h-14 flex-1 flex-col gap-0.5 text-xs text-zinc-600" : "min-h-11 gap-1.5 px-1 text-sm text-zinc-600"
      } ${mode === "off" ? "" : "invisible"}`}
    >
      <PinIcon className={place === "tab" ? "h-6 w-6 sm:h-4 sm:w-4" : "h-4 w-4"} />
      Feedback
    </button>
  );
  if (mode === "off") return button;

  // Drawn straight onto the page's body: the tab bar is fixed, and the pin's place is counted from the page's top.
  const sheets = (
    <>
      {mode === "picking" && (
        <>
          {/* Covers the page, so tapping a button points at it instead of pressing it. The page still scrolls. */}
          <div
            ref={cover}
            className="fixed inset-0 z-40 cursor-crosshair bg-zinc-900/5"
            onPointerMove={(e) => {
              if (e.pointerType !== "mouse") return;
              const el = under(e.clientX, e.clientY);
              const r = el && el !== document.documentElement && el !== document.body ? el.getBoundingClientRect() : null;
              setOutline(r && { left: r.left, top: r.top, width: r.width, height: r.height });
            }}
            onClick={(e) => {
              const el = under(e.clientX, e.clientY);
              const { innerWidth: width, innerHeight: height } = window;
              write({
                spot: { label: el ? spotLabel(el) : "This page", x: e.clientX / width, y: e.clientY / height, width, height },
                left: e.pageX,
                top: e.pageY,
              });
            }}
          />
          {outline && <div aria-hidden className="pointer-events-none fixed z-40 rounded-md outline-2 outline-blue-600" style={outline} />}
          {/* At the bottom, where the footer leaves room, so nothing on the page is out of reach. */}
          <div role="region" aria-label="Feedback" className="fixed inset-x-0 bottom-0 z-50 flex flex-wrap items-center gap-x-4 gap-y-2 bg-zinc-900 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-white">
            <p className="font-medium">Tap what you want to talk about</p>
            <div className="flex gap-2 text-sm">
              <button type="button" onClick={() => write(null)} className="rounded-lg border border-zinc-500 px-3 py-1.5">
                Whole page
              </button>
              <button type="button" onClick={close} className="rounded-lg border border-zinc-500 px-3 py-1.5">
                Cancel
              </button>
            </div>
          </div>
        </>
      )}

      {mode === "writing" && pin && (
        <PinIcon
          className="pointer-events-none absolute z-40 h-8 w-8 -translate-x-1/2 -translate-y-full text-blue-600"
          style={{ left: pin.left, top: pin.top }}
        />
      )}

      {(mode === "writing" || mode === "sent") && (
        <div
          role="dialog"
          aria-label="Feedback"
          className="fixed inset-x-0 bottom-0 z-50 rounded-t-2xl border border-zinc-300 bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-xl sm:inset-x-auto sm:right-4 sm:bottom-4 sm:w-96 sm:rounded-2xl"
        >
          {mode === "sent" ? (
            <>
              <p role="status" className="font-medium">
                Thanks, it&apos;s sent.
              </p>
              <div className="mt-3 flex gap-3">
                <button type="button" onClick={close} className="rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white">
                  Close
                </button>
                <Link href={listHref} onClick={close} className="rounded-lg border border-zinc-300 px-4 py-2.5 font-medium">
                  See your feedback
                </Link>
              </div>
            </>
          ) : (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!busy) send();
              }}
              className="flex flex-col gap-3"
            >
              <p className="text-sm text-zinc-600">
                About: <strong className="text-zinc-900">{pin ? pin.spot.label : "The whole page"}</strong>
              </p>
              <textarea
                ref={box}
                aria-label="Your feedback"
                value={text}
                onChange={(e) => setText(e.target.value)}
                rows={3}
                maxLength={FEEDBACK_MAX_CHARS}
                readOnly={busy}
                placeholder="What would you change, add or fix?"
                className="rounded-lg border border-zinc-300 px-3 py-2.5 text-base outline-none focus:border-zinc-900"
              />
              {message && (
                <p role="alert" className="text-sm text-red-700">
                  {message}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button disabled={busy} className="rounded-lg bg-zinc-900 px-4 py-2.5 font-medium text-white disabled:opacity-50">
                  {busy ? "Sending…" : "Send"}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setPin(null);
                    setMode("picking");
                  }}
                  className="rounded-lg border border-zinc-300 px-4 py-2.5 font-medium"
                >
                  {pin ? "Move pin" : "Add a pin"}
                </button>
                <button type="button" disabled={busy} onClick={close} className="px-2 py-2.5 text-zinc-600">
                  Cancel
                </button>
              </div>
              {isStudent && (
                <p className="text-xs text-zinc-600">
                  This isn&apos;t read straight away. If you&apos;re upset or don&apos;t feel safe, tell an adult you trust or call Kids Helpline on 1800 55 1800.
                </p>
              )}
            </form>
          )}
        </div>
      )}
    </>
  );
  return (
    <>
      {button}
      {createPortal(sheets, document.body)}
    </>
  );
}

function PinIcon({ className, style }: { className: string; style?: React.CSSProperties }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={className} style={style}>
      <path fill="currentColor" fillRule="evenodd" d="M12 23s8-7.6 8-13.5A8 8 0 0 0 4 9.5C4 15.4 12 23 12 23zm0-10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
    </svg>
  );
}
