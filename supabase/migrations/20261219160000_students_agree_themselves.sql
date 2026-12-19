-- Students aged 16 or over can agree for themselves (Nimesh, 19 December 2026).
-- Before: every student needed a parent's or guardian's consent on record.
-- Now: either that, or the student agrees at their first log-in (/welcome).
-- Security model (CLAUDE.md 6.2): no new table or policy. People who can already read
-- a profile can read these. Nobody can change them through the API (only display_name
-- may be updated); server code does it, for an admin or for the student themself.

alter table public.profiles
  -- Set by an admin when adding the student: they'll agree for themself.
  add column agrees_for_self boolean not null default false,
  -- When the student said they're 16 or over and agreed. Empty until then.
  add column self_agreed_at timestamptz;

comment on column public.profiles.agrees_for_self is 'The student is 16 or over and agrees for themself, so no parent consent is needed.';
comment on column public.profiles.self_agreed_at is 'When the student confirmed being 16 or over and agreed. No date of birth is kept.';

alter table public.profiles
  drop constraint students_need_guardian_consent,
  add constraint students_need_consent
    check (role <> 'student' or guardian_consent_at is not null or agrees_for_self),
  -- A safety net for mistakes: nobody in Year 9 or below agrees for themself.
  add constraint self_consent_is_for_older_students
    check (not agrees_for_self or (role = 'student' and year_level >= 10)),
  add constraint only_self_consent_has_a_date
    check (self_agreed_at is null or agrees_for_self);
