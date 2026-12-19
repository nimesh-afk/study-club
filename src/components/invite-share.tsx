"use client";

import { useState } from "react";

const TEXT = "I'm using this to practise for Year 12. Want in?";

// Opens the phone's own share sheet, or copies the link. We never see who gets it.
export function InviteShare({ path }: { path: string }) {
  const [note, setNote] = useState("");
  const copy = async () => {
    const url = `${location.origin}${path}`;
    try {
      await navigator.clipboard.writeText(`${TEXT} ${url}`);
      setNote("Copied. Paste it into a message.");
    } catch {
      setNote(`Copy this link: ${url}`);
    }
  };
  const share = async () => {
    if (!navigator.share) return copy();
    try {
      await navigator.share({ text: TEXT, url: `${location.origin}${path}` });
    } catch {} // they closed the share sheet
  };
  return (
    <div className="mt-5">
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={share} className="min-h-12 rounded-lg bg-zinc-900 px-5 font-medium text-white">
          Send my link
        </button>
        <button type="button" onClick={copy} className="min-h-12 rounded-lg border border-zinc-300 px-5 font-medium">
          Copy it
        </button>
      </div>
      <p role="status" className="mt-2 text-sm break-words">
        {note}
      </p>
    </div>
  );
}
