// Every setting for the daily review lives here (CLAUDE.md 1 "Spaced repetition").

// Questions in one review session, in one subject. There is no daily limit: a
// student can start another session as long as there are questions ready.
export const SESSION_SIZE = 10;

// FSRS aims for this chance of remembering a card when it comes due.
export const REQUEST_RETENTION = 0.9;
// No card is scheduled further out than this many days.
export const MAXIMUM_INTERVAL_DAYS = 365;
// A missed card comes back after this long, the same day. A right answer always
// waits at least a day, even the first time.
export const MISSED_AGAIN_AFTER = "10m";

// A topic is "Secure" when at least SECURE_SHARE of its cards are scheduled
// SECURE_DAYS or more days out. It falls back to "Practising" below that. A card
// more than SECURE_GRACE_DAYS overdue stops counting, so a topic that isn't
// reviewed doesn't stay "Secure".
export const SECURE_DAYS = 21;
export const SECURE_SHARE = 0.8;
export const SECURE_GRACE_DAYS = 14;

// The study club's "day" starts at midnight Melbourne time.
export const TIME_ZONE = "Australia/Melbourne";
