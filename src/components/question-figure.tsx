"use client";

import { useState } from "react";

// A question's figure (diagram, graph, structure or table). The URL is a
// short-lived signed link to the private "figures" bucket.
export function QuestionFigure({ url }: { url: string | null }) {
  const [big, setBig] = useState(false);
  if (!url) return null;
  return (
    // A plain <img>: signed links change every time, so Next's image optimiser
    // would only add work.
    <div className="my-3 rounded-lg border border-zinc-200 bg-white">
      {/* Zoomed in, the figure is wider than the screen and scrolls sideways in its own box. */}
      <div className="overflow-x-auto p-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt="Figure for this question"
          className={big ? "w-[220%] max-w-none" : "mx-auto max-h-[28rem] max-w-full object-contain"}
        />
      </div>
      {/* Small print on an exam figure is too small to read at phone width. */}
      <button
        type="button"
        onClick={() => setBig(!big)}
        aria-pressed={big}
        className="w-full border-t border-zinc-200 px-3 py-2.5 text-sm text-zinc-600 sm:hidden"
      >
        {big ? "Zoom out" : "Zoom in"}
      </button>
    </div>
  );
}
