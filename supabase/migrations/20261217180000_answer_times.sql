-- How long a student took to answer a daily review question (CLAUDE.md 9, 17 Dec 2026).
-- Null: not measured (older answers) or too long to mean anything (walked away).
-- Quiz times need no change here: they go in checkpoint_attempts.results as "ms".
-- No new table, so the existing RLS policies and grants on review_logs apply:
-- the student, linked mentors/parents and admins read; only server code writes.
alter table public.review_logs
  add column answer_ms integer check (answer_ms between 0 and 600000);
