"use client";

import { useEffect, useRef, type ReactNode } from "react";

// A section that opens and closes when its heading is tapped. This browser
// remembers the choice (only "open" or "closed", nothing personal), so a
// section is still open when the student comes back from a topic.
export function Collapsible({
  id,
  defaultOpen,
  summary,
  children,
  className = "",
}: {
  id: string;
  defaultOpen: boolean;
  summary: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const ref = useRef<HTMLDetailsElement>(null);
  const key = `section:${id}`;

  useEffect(() => {
    try {
      const saved = localStorage.getItem(key);
      if (saved && ref.current) ref.current.open = saved === "open";
    } catch {
      // Storage can be switched off; the section just starts at its default.
    }
  }, [key]);

  // Saved on a tap only, so the default can still change as the student progresses.
  function remember() {
    try {
      // The click comes just before the section changes, so save the opposite.
      localStorage.setItem(key, ref.current?.open ? "closed" : "open");
    } catch {
      // As above.
    }
  }

  return (
    <details ref={ref} open={defaultOpen} className={className}>
      <summary
        onClick={remember}
        className="flex cursor-pointer list-none items-start gap-3 rounded-xl px-4 py-3 hover:bg-zinc-50 [&::-webkit-details-marker]:hidden [details[open]>&>svg]:rotate-90"
      >
        <svg aria-hidden viewBox="0 0 20 20" className="mt-1 h-4 w-4 shrink-0 text-zinc-500 transition-transform">
          <path d="M7 4l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <div className="min-w-0 flex-1">{summary}</div>
      </summary>
      {children}
    </details>
  );
}
