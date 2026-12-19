"use client";

// Where this visitor came from, kept in this browser tab only, so a sign-up can
// be matched to a channel. No cookies, and nothing follows anyone to other sites.
import { sourceFrom } from "@/lib/marketing/rules";
import { SOURCES, type MarketingEvent, type Source } from "@/lib/marketing/config";

const KEY = "study-club-visit";
export type Visit = { source: Source; firstPage: string; started: boolean; seen: string[] };

let memory: Visit | null = null; // used when the tab's storage is switched off

// The first page of the visit decides; later pages keep it.
export function readVisit(): { visit: Visit; isNew: boolean } {
  let saved = memory;
  try {
    saved = JSON.parse(sessionStorage.getItem(KEY) ?? "null") ?? memory;
  } catch {}
  if (saved && Array.isArray(saved.seen) && (SOURCES as readonly string[]).includes(saved.source)) return { visit: saved, isNew: false };
  const label = new URLSearchParams(location.search).get("from");
  const visit = { source: sourceFrom(label, document.referrer, location.hostname), firstPage: location.pathname, started: false, seen: [] };
  saveVisit(visit);
  return { visit, isNew: true };
}

export function saveVisit(visit: Visit) {
  memory = visit;
  try {
    sessionStorage.setItem(KEY, JSON.stringify(visit));
  } catch {}
}

export function count(event: MarketingEvent, page: string, variant: string, source: Source) {
  void fetch("/api/visit", {
    method: "POST",
    keepalive: true,
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ event, page, variant, source }),
  }).catch(() => {});
}
