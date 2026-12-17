// Every setting for the daily review lives here (CLAUDE.md 1 "Spaced repetition").

// Questions in one review session, in one subject. There is no daily limit: a
// student can start another session as long as there are questions ready.
export const SESSION_SIZE = 10;

// FSRS aims for this chance of remembering a card when it comes due.
export const REQUEST_RETENTION = 0.9;
// No card is scheduled further out than this many days.
export const MAXIMUM_INTERVAL_DAYS = 365;

// A topic is "Secure" when at least SECURE_SHARE of its cards are scheduled
// SECURE_DAYS or more days out. It falls back to "Practising" below that.
export const SECURE_DAYS = 21;
export const SECURE_SHARE = 0.8;

// The study club's "day" starts at midnight Melbourne time.
export const TIME_ZONE = "Australia/Melbourne";
