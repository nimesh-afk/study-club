// Answer times. They come from the student's browser, so they're checked here
// and only ever used as information: they never change a rating.

export const MAX_ANSWER_MS = 10 * 60 * 1000;

// A usable time in whole milliseconds, or null (missing, odd, or over 10
// minutes: the student probably walked away).
export function cleanMs(value: unknown): number | null {
  const ms = typeof value === "string" && value.trim() ? Number(value) : value;
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms <= 0 || ms > MAX_ANSWER_MS) return null;
  return Math.round(ms);
}

export function median(values: number[]): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
}

// "45 s", "1 min 20 s"
export function showTime(ms: number): string {
  const seconds = Math.max(1, Math.round(ms / 1000));
  if (seconds < 60) return `${seconds} s`;
  return `${Math.floor(seconds / 60)} min${seconds % 60 ? ` ${seconds % 60} s` : ""}`;
}
