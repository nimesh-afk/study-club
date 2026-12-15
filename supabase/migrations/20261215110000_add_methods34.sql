-- Adds VCE Mathematical Methods Units 3&4 as a subject (CLAUDE.md 1 "Subjects").
-- Data only: no new tables, no RLS or grant changes. Logged-in users can already
-- read subjects; topics and questions are added later through the mentor screens.
--
-- VCAA publishes one combined VCE Mathematics Study Design (2023) for Foundation,
-- General, Methods and Specialist, so the scope note tells the AI to use only
-- the Mathematical Methods Units 3 and 4 section.

insert into public.subjects
  (code, name, current_study_design_version, level_label, grouping_label, scope_note)
values
  ('METH34', 'VCE Mathematical Methods Units 3&4', 'VCE Mathematics 2023–2027', 'Units 3 and 4',
   'Area of study',
   'Mathematical Methods Units 3 and 4 only (ignore Units 1 and 2, and ignore Foundation, General and Specialist Mathematics)')
on conflict (code) do nothing;
