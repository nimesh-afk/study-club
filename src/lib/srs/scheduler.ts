// FSRS wrapper (ts-fsrs). Turns a database row into an FSRS card, applies a
// rating, and turns the result back into rows. Pure functions, no I/O.
import { Rating, State, createEmptyCard, fsrs, generatorParameters, type Card, type Grade } from "ts-fsrs";
import { MAXIMUM_INTERVAL_DAYS, MISSED_AGAIN_AFTER, REQUEST_RETENTION } from "./config.ts";

// The FSRS columns of a row in the `cards` table.
export type CardSchedule = {
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reps: number;
  lapses: number;
  state: number;
  last_review: string | null;
};

// The columns of a `review_logs` row that come from FSRS.
export type LogSchedule = {
  rating: number;
  state: number;
  due: string;
  stability: number;
  difficulty: number;
  elapsed_days: number;
  last_elapsed_days: number;
  scheduled_days: number;
  learning_steps: number;
  reviewed_at: string;
};

export type ReviewRating = "again" | "hard" | "good" | "easy";

const RATING: Record<ReviewRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

export function isReviewRating(value: string): value is ReviewRating {
  return value in RATING;
}

const scheduler = fsrs(
  generatorParameters({
    request_retention: REQUEST_RETENTION,
    maximum_interval: MAXIMUM_INTERVAL_DAYS,
    // A little randomness stops cards learned together from always coming back together.
    enable_fuzz: true,
    // One short step, for missed cards only: the first right answer waits days, not minutes.
    learning_steps: [MISSED_AGAIN_AFTER],
    relearning_steps: [MISSED_AGAIN_AFTER],
  }),
);

// Schedule columns for a brand-new card (due straight away).
export function newCardSchedule(now: Date): CardSchedule {
  return toRow(createEmptyCard(now));
}

function toRow(card: Card): CardSchedule {
  return {
    due: card.due.toISOString(),
    stability: card.stability,
    difficulty: card.difficulty,
    elapsed_days: card.elapsed_days,
    scheduled_days: card.scheduled_days,
    learning_steps: card.learning_steps,
    reps: card.reps,
    lapses: card.lapses,
    state: card.state,
    last_review: card.last_review ? card.last_review.toISOString() : null,
  };
}

function fromRow(row: CardSchedule): Card {
  return {
    due: new Date(row.due),
    stability: row.stability,
    difficulty: row.difficulty,
    elapsed_days: row.elapsed_days,
    scheduled_days: row.scheduled_days,
    learning_steps: row.learning_steps,
    reps: row.reps,
    lapses: row.lapses,
    state: row.state,
    last_review: row.last_review ? new Date(row.last_review) : undefined,
  };
}

// "Hard" on a card that is still being learned (new, or just missed) repeats the
// short step every time in FSRS, so it could go round for ever. Here it comes
// back tomorrow as a normal review instead.
function hardTomorrow(card: Card, now: Date): Card {
  return {
    ...card,
    state: State.Review,
    learning_steps: 0,
    scheduled_days: 1,
    due: new Date(now.getTime() + 24 * 60 * 60 * 1000),
  };
}

// Applies one rating. Returns the card's new schedule and the log row
// (the log keeps the schedule from BEFORE the review, as ts-fsrs does).
export function applyRating(
  row: CardSchedule,
  rating: ReviewRating,
  now: Date,
): { card: CardSchedule; log: LogSchedule } {
  const { card, log } = scheduler.next(fromRow(row), now, RATING[rating]);
  const stuck = rating === "hard" && row.state !== State.Review;
  return {
    card: toRow(stuck ? hardTomorrow(card, now) : card),
    log: {
      rating: log.rating,
      state: log.state,
      due: log.due.toISOString(),
      stability: log.stability,
      difficulty: log.difficulty,
      elapsed_days: log.elapsed_days,
      last_elapsed_days: log.last_elapsed_days,
      scheduled_days: log.scheduled_days,
      learning_steps: log.learning_steps,
      reviewed_at: log.review.toISOString(),
    },
  };
}

// Auto-marked questions (MCQ, numeric): right = Good, wrong = Again.
export function ratingForResult(correct: boolean): ReviewRating {
  return correct ? "good" : "again";
}
