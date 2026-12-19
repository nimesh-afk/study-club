"use client";

import { useState } from "react";

// Opens the phone's own share sheet, or copies the link where there isn't one.
// We never see who it's sent to.
export function ShareButton({ label, text, path }: { label: string; text: string; path: string }) {
  const [note, setNote] = useState("");
  async function share() {
    const url = `${location.origin}${path}`;
    if (navigator.share) {
      try {
        await navigator.share({ text, url });
      } catch {} // they closed the share sheet
      return;
    }
    try {
      await navigator.clipboard.writeText(`${text} ${url}`);
      setNote("Copied. Paste it into a message.");
    } catch {
      setNote(`Copy this link: ${url}`);
    }
  }
  return (
    <div>
      <button
        type="button"
        onClick={share}
        className="inline-flex min-h-13 items-center bg-[#1d3c9e] px-6 text-lg font-semibold text-white outline-offset-2 hover:bg-[#162f7d] focus-visible:outline-2 focus-visible:outline-[#1d3c9e]"
      >
        {label}
      </button>
      <p role="status" className="mt-2 text-base break-words empty:hidden">
        {note}
      </p>
    </div>
  );
}
