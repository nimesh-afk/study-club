"use client";

import { useEffect } from "react";
import { count, readVisit, saveVisit } from "./visit";

// Counts one visit for each browser tab, and each page they open once.
export function VisitCounter({ page, variant }: { page: string; variant: string }) {
  useEffect(() => {
    const { visit, isNew } = readVisit();
    if (isNew) count("visit", page, variant, visit.source);
    if (visit.seen.includes(page)) return;
    saveVisit({ ...visit, seen: [...visit.seen, page] });
    count("view", page, variant, visit.source);
  }, [page, variant]);
  return null;
}
