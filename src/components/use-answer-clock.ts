"use client";

import { useCallback, useEffect, useRef } from "react";

// Times how long a student spends on a question, leaving out time when the page
// is hidden (another tab or app, or the screen is off).
// lap() returns the milliseconds since the last lap, and starts a new one.
export function useAnswerClock(): () => number {
  const startedAt = useRef<number | null>(null); // null while the page is hidden
  const saved = useRef(0);

  useEffect(() => {
    startedAt.current = document.hidden ? null : performance.now();
    function onVisibility() {
      if (document.hidden) {
        if (startedAt.current !== null) saved.current += performance.now() - startedAt.current;
        startedAt.current = null;
      } else {
        startedAt.current ??= performance.now();
      }
    }
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  return useCallback(() => {
    const now = performance.now();
    const total = saved.current + (startedAt.current === null ? 0 : now - startedAt.current);
    saved.current = 0;
    if (startedAt.current !== null) startedAt.current = now;
    return total;
  }, []);
}
