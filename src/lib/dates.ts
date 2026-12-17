// Dates and times as shown on screen. The server runs in UTC, so always say Melbourne.
import { TIME_ZONE } from "./srs/config";

export function showDate(value: string): string {
  return new Date(value).toLocaleDateString("en-AU", { timeZone: TIME_ZONE });
}

export function showDateTime(value: string): string {
  return new Date(value).toLocaleString("en-AU", { timeZone: TIME_ZONE, dateStyle: "medium", timeStyle: "short" });
}
