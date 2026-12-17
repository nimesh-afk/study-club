-- Adds VCE Biology Units 3&4 as a subject (CLAUDE.md 1 "Subjects").
-- Data only: no new tables, no RLS or grant changes. Logged-in users reach a
-- subject once they are enrolled in it; topics and questions are added later.
--
-- VCAA no longer gives VCE study designs an end date, so the version is
-- "from 2022" (the current file is version 1.2, April 2026).

insert into public.subjects
  (code, name, current_study_design_version, level_label, grouping_label, scope_note)
values
  ('BIOL34', 'VCE Biology Units 3&4', 'VCE Biology from 2022', 'Units 3 and 4',
   'Area of study',
   'Units 3 and 4 only (ignore Units 1 and 2)')
on conflict (code) do nothing;
