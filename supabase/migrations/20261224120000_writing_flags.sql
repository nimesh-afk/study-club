-- English 3/4 writing feedback (roadmap job C). Changes: safety_flags allows one more source,
-- 'writing', for a piece of writing that suggests distress. No new table: the writing itself is
-- never saved (saving drafts needs Nimesh's yes on new privacy wording).
-- Security model (CLAUDE.md 6.2): unchanged. Server code writes safety flags; linked mentors
-- and admins read them.

alter table public.safety_flags drop constraint safety_flags_source_check;
alter table public.safety_flags add constraint safety_flags_source_check
  check (source in ('checkpoint', 'notes', 'review', 'explain', 'writing'));
