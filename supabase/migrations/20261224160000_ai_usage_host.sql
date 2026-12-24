-- Which company ran the model for each AI call (docs/OPEN-MODELS.md).
-- Every row so far, and every Claude call, is 'anthropic': the default, so today's code needs no change.
-- Who can read or write ai_usage doesn't change: its row-level security and grants stay as they are.
--
-- Rollback (loses only the host of each call): alter table public.ai_usage drop column host;

alter table public.ai_usage
  add column host text not null default 'anthropic' check (char_length(host) between 1 and 40);
